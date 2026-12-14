
-- Broader admin analytics: use learning_sessions ∪ battles for activity signals,
-- mastery-based subject heatmap, and school-level activity.

CREATE OR REPLACE FUNCTION public.get_admin_overview()
RETURNS TABLE(total_students integer, active_schools integer, avg_score integer, daily_active integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT
    (SELECT COUNT(*)::int FROM public.user_roles WHERE role = 'student'),
    (SELECT COUNT(DISTINCT school)::int FROM public.profiles WHERE school IS NOT NULL AND school <> ''),
    COALESCE((SELECT ROUND(AVG(score))::int FROM public.learning_sessions WHERE score IS NOT NULL AND occurred_at >= current_date - 30), 0),
    (SELECT COUNT(DISTINCT u)::int FROM (
       SELECT player_id AS u FROM public.battles WHERE completed_at::date = current_date AND status='completed'
       UNION
       SELECT user_id AS u FROM public.learning_sessions WHERE occurred_at::date = current_date
     ) x);
END; $$;

CREATE OR REPLACE FUNCTION public.get_admin_monthly_active()
RETURNS TABLE(month_label text, users integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT to_char(m, 'Mon'),
         COALESCE(active.cnt, 0)::int
  FROM generate_series(
    date_trunc('month', current_date) - interval '5 month',
    date_trunc('month', current_date),
    '1 month'
  ) m
  LEFT JOIN LATERAL (
    SELECT COUNT(DISTINCT u) AS cnt FROM (
      SELECT player_id AS u FROM public.battles
        WHERE date_trunc('month', completed_at) = m AND status='completed'
      UNION
      SELECT user_id AS u FROM public.learning_sessions
        WHERE date_trunc('month', occurred_at) = m
    ) y
  ) active ON true
  ORDER BY m;
END; $$;

DROP FUNCTION IF EXISTS public.get_admin_subject_heatmap();
CREATE OR REPLACE FUNCTION public.get_admin_subject_heatmap()
RETURNS TABLE(subject text, avg_mastery integer, students_count integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT sm.subject,
         ROUND(AVG(sm.mastery_score))::int,
         COUNT(DISTINCT sm.user_id)::int
  FROM public.student_mastery sm
  GROUP BY sm.subject
  ORDER BY COUNT(DISTINCT sm.user_id) DESC, AVG(sm.mastery_score) ASC
  LIMIT 14;
END; $$;

CREATE OR REPLACE FUNCTION public.get_admin_school_activity(_limit integer DEFAULT 10)
RETURNS TABLE(school text, students_count integer, active_7d integer, avg_score integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT
    p.school,
    COUNT(DISTINCT p.user_id)::int,
    COUNT(DISTINCT a.u)::int,
    COALESCE(ROUND(AVG(ls.score))::int, 0)
  FROM public.profiles p
  JOIN public.user_roles ur ON ur.user_id = p.user_id AND ur.role = 'student'
  LEFT JOIN LATERAL (
    SELECT user_id AS u FROM public.learning_sessions
      WHERE user_id = p.user_id AND occurred_at >= now() - interval '7 days'
    UNION
    SELECT player_id AS u FROM public.battles
      WHERE player_id = p.user_id AND completed_at >= now() - interval '7 days' AND status='completed'
  ) a ON true
  LEFT JOIN public.learning_sessions ls
    ON ls.user_id = p.user_id AND ls.score IS NOT NULL AND ls.occurred_at >= now() - interval '30 days'
  WHERE p.school IS NOT NULL AND p.school <> ''
  GROUP BY p.school
  ORDER BY COUNT(DISTINCT a.u) DESC, COUNT(DISTINCT p.user_id) DESC
  LIMIT _limit;
END; $$;

CREATE OR REPLACE FUNCTION public.get_admin_daily_active(_days integer DEFAULT 14)
RETURNS TABLE(day date, users integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF _days < 7 OR _days > 60 THEN _days := 14; END IF;

  RETURN QUERY
  SELECT d::date,
         COALESCE(active.cnt, 0)::int
  FROM generate_series(current_date - (_days - 1), current_date, '1 day'::interval) d
  LEFT JOIN LATERAL (
    SELECT COUNT(DISTINCT u) AS cnt FROM (
      SELECT player_id AS u FROM public.battles
        WHERE completed_at::date = d::date AND status='completed'
      UNION
      SELECT user_id AS u FROM public.learning_sessions
        WHERE occurred_at::date = d::date
    ) z
  ) active ON true
  ORDER BY d;
END; $$;
