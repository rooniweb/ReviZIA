
-- Teacher analytics: weak subjects heatmap (from student_mastery) + engagement using learning_sessions
CREATE OR REPLACE FUNCTION public.get_teacher_subject_heatmap()
RETURNS TABLE(subject text, avg_mastery integer, students_count integer, weakness integer)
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
    sm.subject,
    ROUND(AVG(sm.mastery_score))::int,
    COUNT(DISTINCT sm.user_id)::int,
    (100 - ROUND(AVG(sm.mastery_score))::int)
  FROM public.student_mastery sm
  JOIN public.profiles p ON p.user_id = sm.user_id
  WHERE (_school IS NULL OR p.school = _school)
  GROUP BY sm.subject
  ORDER BY AVG(sm.mastery_score) ASC
  LIMIT 12;
END; $$;

-- Replace weekly engagement to use learning_sessions (broader signal than battles)
CREATE OR REPLACE FUNCTION public.get_teacher_weekly_engagement()
RETURNS TABLE(week_label text, active_students integer)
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
    'S' || (ROW_NUMBER() OVER (ORDER BY w))::text,
    COALESCE(active.cnt, 0)::int
  FROM generate_series(
    date_trunc('week', current_date) - interval '5 week',
    date_trunc('week', current_date),
    '1 week'
  ) w
  LEFT JOIN LATERAL (
    SELECT COUNT(DISTINCT u) AS cnt FROM (
      SELECT b.player_id AS u FROM public.battles b
      JOIN public.profiles p ON p.user_id = b.player_id
      WHERE b.completed_at >= w AND b.completed_at < w + interval '1 week'
        AND (_school IS NULL OR p.school = _school)
      UNION
      SELECT ls.user_id AS u FROM public.learning_sessions ls
      JOIN public.profiles p ON p.user_id = ls.user_id
      WHERE ls.occurred_at >= w AND ls.occurred_at < w + interval '1 week'
        AND (_school IS NULL OR p.school = _school)
    ) x
  ) active ON true;
END; $$;

-- Individual student progression for teachers
CREATE OR REPLACE FUNCTION public.get_teacher_student_progress(_student_id uuid)
RETURNS TABLE(day date, avg_score integer, sessions integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF NOT (public.has_role(_uid, 'teacher') OR public.has_role(_uid, 'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT
    d::date,
    COALESCE(ROUND(AVG(ls.score))::int, 0),
    COUNT(ls.id)::int
  FROM generate_series(current_date - 29, current_date, '1 day'::interval) d
  LEFT JOIN public.learning_sessions ls
    ON ls.user_id = _student_id
    AND ls.occurred_at::date = d::date
    AND ls.score IS NOT NULL
  GROUP BY d
  ORDER BY d;
END; $$;
