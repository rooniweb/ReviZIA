
-- 1. parent_child_links table
CREATE TABLE public.parent_child_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid,
  child_id uuid NOT NULL,
  invite_code text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,
  UNIQUE (parent_id, child_id)
);
CREATE UNIQUE INDEX idx_parent_child_links_code ON public.parent_child_links(invite_code) WHERE status = 'pending' AND parent_id IS NULL;
CREATE INDEX idx_pcl_parent ON public.parent_child_links(parent_id);
CREATE INDEX idx_pcl_child ON public.parent_child_links(child_id);

ALTER TABLE public.parent_child_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parents view own links" ON public.parent_child_links
  FOR SELECT TO authenticated USING (auth.uid() = parent_id);
CREATE POLICY "Children view their links" ON public.parent_child_links
  FOR SELECT TO authenticated USING (auth.uid() = child_id);

-- 2. child_alerts table (with generated alert_day for dedup)
CREATE TABLE public.child_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL,
  child_id uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('weak_subject','inactivity','streak_broken','exam_risk','low_engagement')),
  severity text NOT NULL DEFAULT 'info' CHECK (severity IN ('info','warn','critical')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  alert_day date GENERATED ALWAYS AS (((created_at AT TIME ZONE 'UTC'))::date) STORED
);
CREATE UNIQUE INDEX idx_child_alerts_dedup ON public.child_alerts(parent_id, child_id, type, alert_day);
CREATE INDEX idx_child_alerts_parent ON public.child_alerts(parent_id, created_at DESC);

ALTER TABLE public.child_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.child_alerts REPLICA IDENTITY FULL;
CREATE POLICY "Parents see own alerts" ON public.child_alerts
  FOR SELECT TO authenticated USING (auth.uid() = parent_id);
CREATE POLICY "Parents update own alerts" ON public.child_alerts
  FOR UPDATE TO authenticated USING (auth.uid() = parent_id) WITH CHECK (auth.uid() = parent_id);

ALTER PUBLICATION supabase_realtime ADD TABLE public.child_alerts;

-- 3. has_parent_of helper
CREATE OR REPLACE FUNCTION public.has_parent_of(_parent uuid, _child uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.parent_child_links
    WHERE parent_id = _parent AND child_id = _child AND status = 'accepted');
$$;

-- 4. Generate child invite code
CREATE OR REPLACE FUNCTION public.generate_child_invite_code()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _code text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  LOOP
    _code := upper(substring(encode(gen_random_bytes(6),'base64') from 1 for 6));
    _code := regexp_replace(_code, '[^A-Z0-9]', 'X', 'g');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.parent_child_links WHERE invite_code = _code AND parent_id IS NULL AND status='pending');
  END LOOP;
  DELETE FROM public.parent_child_links WHERE child_id = _uid AND parent_id IS NULL AND status='pending';
  INSERT INTO public.parent_child_links (child_id, invite_code, status) VALUES (_uid, _code, 'pending');
  RETURN _code;
END; $$;

-- 5. Parent redeems code
CREATE OR REPLACE FUNCTION public.parent_redeem_code(_code text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _child uuid; _link_id uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF NOT public.has_role(_uid, 'parent') THEN RAISE EXCEPTION 'Parent role required'; END IF;
  SELECT child_id INTO _child FROM public.parent_child_links
    WHERE invite_code = upper(trim(_code)) AND parent_id IS NULL AND status='pending' LIMIT 1;
  IF _child IS NULL THEN RAISE EXCEPTION 'Invalid or expired code'; END IF;
  IF _child = _uid THEN RAISE EXCEPTION 'Cannot link to yourself'; END IF;
  UPDATE public.parent_child_links SET parent_id = _uid
    WHERE invite_code = upper(trim(_code)) AND parent_id IS NULL
    RETURNING id INTO _link_id;
  RETURN _link_id;
END; $$;

-- 6. Child responds to link
CREATE OR REPLACE FUNCTION public.child_respond_link(_link_id uuid, _accept boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  UPDATE public.parent_child_links
    SET status = CASE WHEN _accept THEN 'accepted' ELSE 'rejected' END,
        accepted_at = CASE WHEN _accept THEN now() ELSE NULL END
    WHERE id = _link_id AND child_id = _uid AND status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'Link not found'; END IF;
END; $$;

-- 7. Get parent children
CREATE OR REPLACE FUNCTION public.get_parent_children()
RETURNS TABLE(child_id uuid, display_name text, school text, status text, linked_at timestamptz, total_xp int, battles_played int, avg_score int, unread_alerts int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF NOT public.has_role(_uid, 'parent') THEN RAISE EXCEPTION 'Parent role required'; END IF;
  RETURN QUERY
  SELECT pcl.child_id, COALESCE(p.display_name, 'Élève'), COALESCE(p.school, ''),
    pcl.status, pcl.accepted_at,
    COALESCE(l.total_xp, 0), COALESCE(l.battles_played, 0),
    COALESCE((SELECT ROUND(AVG(b.player_score::numeric * 100 / NULLIF(b.total_questions,0)))::int
              FROM public.battles b WHERE b.player_id = pcl.child_id AND b.status='completed'
                AND b.completed_at >= current_date - 14), 0),
    (SELECT COUNT(*)::int FROM public.child_alerts ca
       WHERE ca.parent_id = _uid AND ca.child_id = pcl.child_id AND ca.read_at IS NULL)
  FROM public.parent_child_links pcl
  LEFT JOIN public.profiles p ON p.user_id = pcl.child_id
  LEFT JOIN public.leaderboard l ON l.user_id = pcl.child_id
  WHERE pcl.parent_id = _uid
  ORDER BY pcl.created_at DESC;
END; $$;

-- 8. Get parent alerts
CREATE OR REPLACE FUNCTION public.get_parent_alerts(_child uuid DEFAULT NULL, _limit int DEFAULT 50)
RETURNS TABLE(id uuid, child_id uuid, child_name text, type text, severity text, payload jsonb, read_at timestamptz, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF NOT public.has_role(_uid, 'parent') THEN RAISE EXCEPTION 'Parent role required'; END IF;
  RETURN QUERY
  SELECT ca.id, ca.child_id, COALESCE(p.display_name,'Élève'), ca.type, ca.severity, ca.payload, ca.read_at, ca.created_at
  FROM public.child_alerts ca
  LEFT JOIN public.profiles p ON p.user_id = ca.child_id
  WHERE ca.parent_id = _uid AND (_child IS NULL OR ca.child_id = _child)
  ORDER BY ca.read_at NULLS FIRST, ca.created_at DESC
  LIMIT _limit;
END; $$;

-- 9. Mark alert as read
CREATE OR REPLACE FUNCTION public.mark_alert_read(_alert_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.child_alerts SET read_at = now()
    WHERE id = _alert_id AND parent_id = auth.uid() AND read_at IS NULL;
END; $$;

-- 10. Compute alerts
CREATE OR REPLACE FUNCTION public.compute_child_alerts(_parent uuid DEFAULT auth.uid())
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _child uuid; _count int := 0;
  _last_activity timestamptz; _avg14 numeric; _avg_prev numeric;
  _sessions int; _streak int; _weak_subj record;
BEGIN
  IF _parent IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _parent <> auth.uid() AND NOT public.has_role(auth.uid(),'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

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
END; $$;

-- 11. Grants
REVOKE EXECUTE ON FUNCTION public.has_parent_of(uuid,uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.generate_child_invite_code() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.parent_redeem_code(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.child_respond_link(uuid, boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_parent_children() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_parent_alerts(uuid, int) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.mark_alert_read(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.compute_child_alerts(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_parent_of(uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_child_invite_code() TO authenticated;
GRANT EXECUTE ON FUNCTION public.parent_redeem_code(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.child_respond_link(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_parent_children() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_parent_alerts(uuid, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_alert_read(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.compute_child_alerts(uuid) TO authenticated;
