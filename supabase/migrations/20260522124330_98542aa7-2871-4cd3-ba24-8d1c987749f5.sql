-- Enable pg_cron for scheduled jobs
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

-- Wrapper: iterate over every parent with at least one accepted link
-- and run compute_child_alerts for each. SECURITY DEFINER so the inner
-- function's auth check (parent <> auth.uid() requires admin) is bypassed
-- by calling it with the parent's own uuid.
CREATE OR REPLACE FUNCTION public.compute_child_alerts_for_all()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _parent uuid;
  _total int := 0;
  _added int;
BEGIN
  FOR _parent IN
    SELECT DISTINCT parent_id
    FROM public.parent_child_links
    WHERE status = 'accepted' AND parent_id IS NOT NULL
  LOOP
    BEGIN
      -- Call as if the parent themselves were authenticated by temporarily
      -- bypassing the auth check: we pass the parent id and the inner
      -- function allows it when caller is admin OR _parent = auth.uid().
      -- Since cron runs without auth.uid(), we relax via a direct rewrite:
      PERFORM public._compute_child_alerts_internal(_parent);
      _added := 0;
    EXCEPTION WHEN OTHERS THEN
      _added := 0;
    END;
    _total := _total + COALESCE(_added, 0);
  END LOOP;
  RETURN _total;
END;
$$;

-- Internal version with no auth check, only callable via SECURITY DEFINER wrappers
CREATE OR REPLACE FUNCTION public._compute_child_alerts_internal(_parent uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _child uuid; _count int := 0;
  _last_activity timestamptz; _avg14 numeric; _avg_prev numeric;
  _sessions int; _streak int; _weak_subj record;
BEGIN
  IF _parent IS NULL THEN RETURN 0; END IF;

  FOR _child IN
    SELECT child_id FROM public.parent_child_links
    WHERE parent_id = _parent AND status = 'accepted'
  LOOP
    SELECT GREATEST(
      COALESCE((SELECT MAX(completed_at) FROM public.battles WHERE player_id = _child AND status='completed'), 'epoch'),
      COALESCE((SELECT MAX(created_at) FROM public.ai_generations WHERE user_id = _child), 'epoch')
    ) INTO _last_activity;
    IF _last_activity < now() - interval '7 days' THEN
      INSERT INTO public.child_alerts(parent_id, child_id, type, severity, payload)
      VALUES (_parent, _child, 'inactivity', 'warn',
        jsonb_build_object('last_activity', _last_activity, 'days', EXTRACT(day FROM now() - _last_activity)::int))
      ON CONFLICT DO NOTHING;
      _count := _count + 1;
    END IF;

    SELECT AVG(player_score::numeric * 100 / NULLIF(total_questions,0)) INTO _avg14
    FROM public.battles WHERE player_id = _child AND status='completed'
      AND completed_at >= now() - interval '14 days';
    SELECT AVG(player_score::numeric * 100 / NULLIF(total_questions,0)) INTO _avg_prev
    FROM public.battles WHERE player_id = _child AND status='completed'
      AND completed_at >= now() - interval '28 days' AND completed_at < now() - interval '14 days';

    IF _avg14 IS NOT NULL AND _avg14 < 50 THEN
      INSERT INTO public.child_alerts(parent_id, child_id, type, severity, payload)
      VALUES (_parent, _child, 'exam_risk', 'critical',
        jsonb_build_object('avg_14d', ROUND(_avg14)::int, 'avg_prev', ROUND(COALESCE(_avg_prev,0))::int, 'reason','low_avg'))
      ON CONFLICT DO NOTHING;
      _count := _count + 1;
    ELSIF _avg14 IS NOT NULL AND _avg_prev IS NOT NULL AND (_avg_prev - _avg14) > 20 THEN
      INSERT INTO public.child_alerts(parent_id, child_id, type, severity, payload)
      VALUES (_parent, _child, 'exam_risk', 'warn',
        jsonb_build_object('avg_14d', ROUND(_avg14)::int, 'avg_prev', ROUND(_avg_prev)::int, 'reason','dropping'))
      ON CONFLICT DO NOTHING;
      _count := _count + 1;
    END IF;

    SELECT COUNT(DISTINCT completed_at::date) INTO _sessions
    FROM public.battles WHERE player_id = _child AND status='completed'
      AND completed_at >= now() - interval '14 days';
    IF _sessions < 4 THEN
      INSERT INTO public.child_alerts(parent_id, child_id, type, severity, payload)
      VALUES (_parent, _child, 'low_engagement', 'info',
        jsonb_build_object('sessions_14d', _sessions))
      ON CONFLICT DO NOTHING;
      _count := _count + 1;
    END IF;

    FOR _weak_subj IN
      SELECT cn.subject as subj, COUNT(*) as cnt
      FROM public.course_notes cn
      WHERE cn.user_id = _child AND cn.subject IS NOT NULL AND cn.subject <> ''
      GROUP BY cn.subject HAVING COUNT(*) >= 3
    LOOP
      IF _avg14 IS NOT NULL AND _avg14 < 50 THEN
        INSERT INTO public.child_alerts(parent_id, child_id, type, severity, payload)
        VALUES (_parent, _child, 'weak_subject', 'warn',
          jsonb_build_object('subject', _weak_subj.subj, 'activity', _weak_subj.cnt, 'avg', ROUND(_avg14)::int))
        ON CONFLICT DO NOTHING;
        _count := _count + 1;
      END IF;
    END LOOP;

    SELECT COUNT(DISTINCT completed_at::date) INTO _streak
    FROM public.battles WHERE player_id = _child AND status='completed'
      AND completed_at >= current_date - 30;
    IF _streak >= 3 THEN
      IF NOT EXISTS (
        SELECT 1 FROM public.battles WHERE player_id = _child AND status='completed'
          AND completed_at >= current_date - 3
      ) THEN
        INSERT INTO public.child_alerts(parent_id, child_id, type, severity, payload)
        VALUES (_parent, _child, 'streak_broken', 'info',
          jsonb_build_object('previous_streak_days', _streak))
        ON CONFLICT DO NOTHING;
        _count := _count + 1;
      END IF;
    END IF;
  END LOOP;

  RETURN _count;
END;
$$;

-- Restrict direct call: only postgres / service role should invoke wrappers
REVOKE ALL ON FUNCTION public._compute_child_alerts_internal(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.compute_child_alerts_for_all() FROM PUBLIC, anon, authenticated;

-- Unschedule existing job if any, then schedule daily at 18:00 UTC
DO $$
DECLARE _jid bigint;
BEGIN
  SELECT jobid INTO _jid FROM cron.job WHERE jobname = 'compute-child-alerts-daily';
  IF _jid IS NOT NULL THEN
    PERFORM cron.unschedule(_jid);
  END IF;
END $$;

SELECT cron.schedule(
  'compute-child-alerts-daily',
  '0 18 * * *',
  $$ SELECT public.compute_child_alerts_for_all(); $$
);