
-- ============================================================
-- JALON 1 — Analytics réels : fonctions d'agrégation
-- Toutes en SECURITY DEFINER, vérification d'autorisation interne.
-- ============================================================

-- ---------- ÉLÈVE ----------

CREATE OR REPLACE FUNCTION public.get_student_overview(_user_id uuid DEFAULT auth.uid())
RETURNS TABLE(total_xp int, battles_played int, battles_won int, avg_score int, documents_count int, quizzes_count int, streak_days int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF _user_id IS DISTINCT FROM auth.uid() AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT
    COALESCE((SELECT l.total_xp FROM public.leaderboard l WHERE l.user_id = _user_id), 0),
    COALESCE((SELECT l.battles_played FROM public.leaderboard l WHERE l.user_id = _user_id), 0),
    COALESCE((SELECT l.battles_won FROM public.leaderboard l WHERE l.user_id = _user_id), 0),
    COALESCE((SELECT ROUND(AVG(b.player_score::numeric * 100 / NULLIF(b.total_questions,0)))::int
              FROM public.battles b WHERE b.player_id = _user_id AND b.status = 'completed'), 0),
    (SELECT COUNT(*)::int FROM public.documents WHERE user_id = _user_id),
    (SELECT COUNT(*)::int FROM public.ai_generations WHERE user_id = _user_id AND type::text = 'quiz'),
    COALESCE((SELECT COUNT(DISTINCT b.completed_at::date)::int
              FROM public.battles b
              WHERE b.player_id = _user_id
                AND b.status = 'completed'
                AND b.completed_at >= current_date - 30), 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_student_weekly_stats(_user_id uuid DEFAULT auth.uid())
RETURNS TABLE(day date, day_label text, battles_count int, avg_score int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF _user_id IS DISTINCT FROM auth.uid() AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT
    d::date,
    to_char(d, 'Dy'),
    COUNT(b.id)::int,
    COALESCE(ROUND(AVG(b.player_score::numeric * 100 / NULLIF(b.total_questions,0)))::int, 0)
  FROM generate_series(current_date - 6, current_date, '1 day'::interval) d
  LEFT JOIN public.battles b
    ON b.player_id = _user_id
    AND b.completed_at::date = d::date
    AND b.status = 'completed'
  GROUP BY d
  ORDER BY d;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_student_subject_activity(_user_id uuid DEFAULT auth.uid())
RETURNS TABLE(subject text, activity_count int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF _user_id IS DISTINCT FROM auth.uid() AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT s.subj, COUNT(*)::int
  FROM (
    SELECT cn.subject AS subj FROM public.course_notes cn WHERE cn.user_id = _user_id AND cn.subject IS NOT NULL
    UNION ALL
    SELECT (d.metadata->>'subject') AS subj FROM public.documents d WHERE d.user_id = _user_id AND d.metadata->>'subject' IS NOT NULL
  ) s
  WHERE s.subj IS NOT NULL AND s.subj <> ''
  GROUP BY s.subj
  ORDER BY COUNT(*) DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_student_recent_activity(_user_id uuid DEFAULT auth.uid(), _limit int DEFAULT 10)
RETURNS TABLE(kind text, title text, score int, occurred_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF _user_id IS DISTINCT FROM auth.uid() AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  (
    SELECT 'battle'::text,
           COALESCE(bs.display_name, 'Battle'),
           ROUND(b.player_score::numeric * 100 / NULLIF(b.total_questions,0))::int,
           b.completed_at
    FROM public.battles b
    LEFT JOIN public.bot_students bs ON bs.id = b.opponent_bot_id
    WHERE b.player_id = _user_id AND b.status = 'completed'
    ORDER BY b.completed_at DESC
    LIMIT _limit
  )
  UNION ALL
  (
    SELECT g.type::text, g.title, NULL::int, g.created_at
    FROM public.ai_generations g
    WHERE g.user_id = _user_id
    ORDER BY g.created_at DESC
    LIMIT _limit
  )
  ORDER BY occurred_at DESC NULLS LAST
  LIMIT _limit;
END;
$$;

-- ---------- ENSEIGNANT (école-scopé) ----------

CREATE OR REPLACE FUNCTION public.get_teacher_overview()
RETURNS TABLE(students_count int, mcq_generated int, course_notes_count int, school_avg_score int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _school text;
BEGIN
  IF NOT (public.has_role(_uid, 'teacher') OR public.has_role(_uid, 'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  SELECT school INTO _school FROM public.profiles WHERE user_id = _uid;

  RETURN QUERY
  SELECT
    (SELECT COUNT(*)::int
       FROM public.profiles p
       JOIN public.user_roles ur ON ur.user_id = p.user_id
      WHERE ur.role = 'student' AND (_school IS NULL OR p.school = _school)),
    (SELECT COUNT(*)::int FROM public.ai_generations WHERE user_id = _uid AND type::text = 'quiz'),
    (SELECT COUNT(*)::int FROM public.course_notes WHERE user_id = _uid),
    COALESCE((SELECT ROUND(AVG(b.player_score::numeric * 100 / NULLIF(b.total_questions,0)))::int
       FROM public.battles b
       JOIN public.profiles p ON p.user_id = b.player_id
      WHERE b.status = 'completed' AND (_school IS NULL OR p.school = _school)), 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_teacher_class_performance()
RETURNS TABLE(class_name text, students_count int, avg_score int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid(); _school text;
BEGIN
  IF NOT (public.has_role(_uid, 'teacher') OR public.has_role(_uid, 'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  SELECT school INTO _school FROM public.profiles WHERE user_id = _uid;

  RETURN QUERY
  SELECT
    COALESCE(l.class_name, 'Non assignée'),
    COUNT(DISTINCT l.user_id)::int,
    COALESCE(ROUND(AVG(bavg.avg_pct))::int, 0)
  FROM public.leaderboard l
  LEFT JOIN (
    SELECT player_id, AVG(player_score::numeric * 100 / NULLIF(total_questions,0)) AS avg_pct
    FROM public.battles WHERE status = 'completed' GROUP BY player_id
  ) bavg ON bavg.player_id = l.user_id
  WHERE (_school IS NULL OR l.school = _school)
  GROUP BY l.class_name
  ORDER BY COUNT(DISTINCT l.user_id) DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_teacher_weekly_engagement()
RETURNS TABLE(week_label text, active_students int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid(); _school text;
BEGIN
  IF NOT (public.has_role(_uid, 'teacher') OR public.has_role(_uid, 'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  SELECT school INTO _school FROM public.profiles WHERE user_id = _uid;

  RETURN QUERY
  SELECT
    'S' || ((ROW_NUMBER() OVER (ORDER BY w))::int)::text,
    COALESCE(active.cnt, 0)::int
  FROM generate_series(
    date_trunc('week', current_date) - interval '5 week',
    date_trunc('week', current_date),
    '1 week'
  ) w
  LEFT JOIN LATERAL (
    SELECT COUNT(DISTINCT b.player_id) AS cnt
    FROM public.battles b
    JOIN public.profiles p ON p.user_id = b.player_id
    WHERE b.completed_at >= w
      AND b.completed_at < w + interval '1 week'
      AND (_school IS NULL OR p.school = _school)
  ) active ON true;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_teacher_top_students(_limit int DEFAULT 5)
RETURNS TABLE(user_id uuid, display_name text, class_name text, total_xp int, avg_score int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid(); _school text;
BEGIN
  IF NOT (public.has_role(_uid, 'teacher') OR public.has_role(_uid, 'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  SELECT school INTO _school FROM public.profiles WHERE user_id = _uid;

  RETURN QUERY
  SELECT
    l.user_id,
    l.display_name,
    COALESCE(l.class_name, ''),
    COALESCE(l.total_xp, 0),
    COALESCE((SELECT ROUND(AVG(player_score::numeric * 100 / NULLIF(total_questions,0)))::int
              FROM public.battles WHERE player_id = l.user_id AND status='completed'), 0)
  FROM public.leaderboard l
  WHERE (_school IS NULL OR l.school = _school) AND l.user_id IS NOT NULL
  ORDER BY l.total_xp DESC NULLS LAST
  LIMIT _limit;
END;
$$;

-- ---------- ADMIN ----------

CREATE OR REPLACE FUNCTION public.get_admin_overview()
RETURNS TABLE(total_students int, active_schools int, avg_score int, daily_active int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT
    (SELECT COUNT(*)::int FROM public.user_roles WHERE role = 'student'),
    (SELECT COUNT(DISTINCT school)::int FROM public.profiles WHERE school IS NOT NULL AND school <> ''),
    COALESCE((SELECT ROUND(AVG(player_score::numeric * 100 / NULLIF(total_questions,0)))::int
              FROM public.battles WHERE status='completed'), 0),
    (SELECT COUNT(DISTINCT player_id)::int FROM public.battles
      WHERE completed_at::date = current_date AND status='completed');
END;
$$;

CREATE OR REPLACE FUNCTION public.get_admin_class_ranking(_limit int DEFAULT 10)
RETURNS TABLE(class_label text, avg_score int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT
    COALESCE(l.class_name, 'N/A') || ' · ' || COALESCE(NULLIF(l.school,''),'—'),
    COALESCE(ROUND(AVG(bavg.avg_pct))::int, 0)
  FROM public.leaderboard l
  LEFT JOIN (
    SELECT player_id, AVG(player_score::numeric * 100 / NULLIF(total_questions,0)) AS avg_pct
    FROM public.battles WHERE status = 'completed' GROUP BY player_id
  ) bavg ON bavg.player_id = l.user_id
  WHERE l.user_id IS NOT NULL
  GROUP BY l.class_name, l.school
  HAVING COUNT(*) > 0
  ORDER BY AVG(bavg.avg_pct) DESC NULLS LAST
  LIMIT _limit;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_admin_monthly_active()
RETURNS TABLE(month_label text, users int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT
    to_char(m, 'Mon'),
    COALESCE(COUNT(DISTINCT b.player_id),0)::int
  FROM generate_series(
    date_trunc('month', current_date) - interval '5 month',
    date_trunc('month', current_date),
    '1 month'
  ) m
  LEFT JOIN public.battles b
    ON date_trunc('month', b.completed_at) = m AND b.status='completed'
  GROUP BY m
  ORDER BY m;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_admin_subject_heatmap()
RETURNS TABLE(subject text, activity_count int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT s.subj, COUNT(*)::int
  FROM (
    SELECT subject AS subj FROM public.course_notes WHERE subject IS NOT NULL AND subject <> ''
    UNION ALL
    SELECT (metadata->>'subject') AS subj FROM public.documents WHERE metadata->>'subject' IS NOT NULL
  ) s
  WHERE s.subj IS NOT NULL AND s.subj <> ''
  GROUP BY s.subj
  ORDER BY COUNT(*) DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_admin_teacher_activity(_limit int DEFAULT 5)
RETURNS TABLE(user_id uuid, display_name text, school text, mcq_generated int, course_notes_count int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT
    p.user_id,
    COALESCE(p.display_name, 'Enseignant'),
    COALESCE(p.school, '—'),
    (SELECT COUNT(*)::int FROM public.ai_generations WHERE user_id = p.user_id AND type::text='quiz'),
    (SELECT COUNT(*)::int FROM public.course_notes WHERE user_id = p.user_id)
  FROM public.profiles p
  JOIN public.user_roles ur ON ur.user_id = p.user_id
  WHERE ur.role = 'teacher'
  ORDER BY (
    (SELECT COUNT(*) FROM public.ai_generations WHERE user_id = p.user_id AND type::text='quiz') +
    (SELECT COUNT(*) FROM public.course_notes WHERE user_id = p.user_id)
  ) DESC
  LIMIT _limit;
END;
$$;

-- Lock execution to authenticated only
REVOKE EXECUTE ON FUNCTION public.get_student_overview(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_student_weekly_stats(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_student_subject_activity(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_student_recent_activity(uuid, int) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_teacher_overview() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_teacher_class_performance() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_teacher_weekly_engagement() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_teacher_top_students(int) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_overview() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_class_ranking(int) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_monthly_active() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_subject_heatmap() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_teacher_activity(int) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_student_overview(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_student_weekly_stats(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_student_subject_activity(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_student_recent_activity(uuid, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_teacher_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_teacher_class_performance() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_teacher_weekly_engagement() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_teacher_top_students(int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_class_ranking(int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_monthly_active() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_subject_heatmap() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_teacher_activity(int) TO authenticated;

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_battles_player_completed ON public.battles(player_id, completed_at) WHERE status = 'completed';
CREATE INDEX IF NOT EXISTS idx_ai_generations_user_type ON public.ai_generations(user_id, type);
CREATE INDEX IF NOT EXISTS idx_course_notes_subject ON public.course_notes(subject);
CREATE INDEX IF NOT EXISTS idx_profiles_school ON public.profiles(school);
