
-- ai_generations: explicit deny update (no updates allowed via PostgREST)
CREATE POLICY "No direct updates on ai_generations"
ON public.ai_generations
FOR UPDATE
TO authenticated
USING (false)
WITH CHECK (false);

-- child_alerts: deny direct insert (only via SECURITY DEFINER compute_child_alerts)
CREATE POLICY "No direct inserts on child_alerts"
ON public.child_alerts
FOR INSERT
TO authenticated
WITH CHECK (false);

-- child_alerts: parent can delete their own alerts
CREATE POLICY "Parents can delete their own child_alerts"
ON public.child_alerts
FOR DELETE
TO authenticated
USING (auth.uid() = parent_id);

-- parent_child_links: deny direct inserts (only via parent_redeem_code SECURITY DEFINER)
CREATE POLICY "No direct inserts on parent_child_links"
ON public.parent_child_links
FOR INSERT
TO authenticated
WITH CHECK (false);

-- parent_child_links: parent or child can delete their own link
CREATE POLICY "Parent or child can delete their link"
ON public.parent_child_links
FOR DELETE
TO authenticated
USING (auth.uid() = parent_id OR auth.uid() = child_id);

-- parent_child_links: prevent direct updates (status changes go through child_respond_link RPC)
CREATE POLICY "No direct updates on parent_child_links"
ON public.parent_child_links
FOR UPDATE
TO authenticated
USING (false)
WITH CHECK (false);

-- Realtime channel authorization for child_alerts: parents subscribe to topic 'child_alerts:<parent_uuid>'
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Parents can read their own child_alerts realtime topic" ON realtime.messages;
CREATE POLICY "Parents can read their own child_alerts realtime topic"
ON realtime.messages
FOR SELECT
TO authenticated
USING (
  realtime.topic() = 'child_alerts:' || auth.uid()::text
);
