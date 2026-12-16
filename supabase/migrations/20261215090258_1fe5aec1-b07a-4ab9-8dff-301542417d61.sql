DROP POLICY IF EXISTS "Read ticket messages" ON public.knowledge_ticket_messages;
CREATE POLICY "Read own ticket messages"
ON public.knowledge_ticket_messages
FOR SELECT TO authenticated
USING (author_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Public read badges for leaderboards" ON public.immersive_badges;