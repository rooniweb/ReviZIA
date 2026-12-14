-- Ressources de la base de connaissances
CREATE TABLE public.knowledge_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  scope TEXT NOT NULL CHECK (scope IN ('national','school','teacher','personal')),
  subject TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'doc' CHECK (kind IN ('pdf','doc','image','audio','note','video')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL DEFAULT '',
  file_url TEXT,
  minutes INTEGER NOT NULL DEFAULT 5,
  class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE,
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_knowledge_resources_subject ON public.knowledge_resources(subject);
CREATE INDEX idx_knowledge_resources_scope ON public.knowledge_resources(scope);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.knowledge_resources TO authenticated;
GRANT ALL ON public.knowledge_resources TO service_role;

ALTER TABLE public.knowledge_resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read national resources"
ON public.knowledge_resources FOR SELECT TO authenticated
USING (scope = 'national');

CREATE POLICY "Read own resources"
ON public.knowledge_resources FOR SELECT TO authenticated
USING (owner_id = auth.uid());

CREATE POLICY "Read class resources"
ON public.knowledge_resources FOR SELECT TO authenticated
USING (
  class_id IS NOT NULL AND (
    public.is_class_member(class_id, auth.uid())
    OR public.is_class_teacher(class_id, auth.uid())
  )
);

CREATE POLICY "Read school resources"
ON public.knowledge_resources FOR SELECT TO authenticated
USING (school_id IS NOT NULL AND public.is_school_admin(school_id, auth.uid()));

CREATE POLICY "Insert own resources"
ON public.knowledge_resources FOR INSERT TO authenticated
WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Update own resources"
ON public.knowledge_resources FOR UPDATE TO authenticated
USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Delete own resources"
ON public.knowledge_resources FOR DELETE TO authenticated
USING (owner_id = auth.uid());

CREATE TRIGGER trg_knowledge_resources_updated
BEFORE UPDATE ON public.knowledge_resources
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Fil de discussion des tickets d'un module
CREATE TABLE public.knowledge_ticket_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_key TEXT NOT NULL,
  subject TEXT NOT NULL,
  author_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ticket_messages_key ON public.knowledge_ticket_messages(ticket_key);

GRANT SELECT, INSERT, DELETE ON public.knowledge_ticket_messages TO authenticated;
GRANT ALL ON public.knowledge_ticket_messages TO service_role;

ALTER TABLE public.knowledge_ticket_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read ticket messages"
ON public.knowledge_ticket_messages FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Post own ticket messages"
ON public.knowledge_ticket_messages FOR INSERT TO authenticated
WITH CHECK (author_id = auth.uid());

CREATE POLICY "Delete own ticket messages"
ON public.knowledge_ticket_messages FOR DELETE TO authenticated
USING (author_id = auth.uid());