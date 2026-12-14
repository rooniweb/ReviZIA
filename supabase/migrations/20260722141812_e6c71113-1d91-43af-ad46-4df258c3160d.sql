
CREATE TABLE public.workspace_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT 'note',
  source_doc_ids UUID[] NOT NULL DEFAULT '{}',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.workspace_notes TO authenticated;
GRANT ALL ON public.workspace_notes TO service_role;

ALTER TABLE public.workspace_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own workspace notes"
  ON public.workspace_notes FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.set_workspace_notes_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_workspace_notes_updated
BEFORE UPDATE ON public.workspace_notes
FOR EACH ROW EXECUTE FUNCTION public.set_workspace_notes_updated_at();

CREATE INDEX idx_workspace_notes_user ON public.workspace_notes(user_id, created_at DESC);


CREATE TABLE public.workspace_conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL DEFAULT 'Nouvelle conversation',
  source_doc_ids UUID[] NOT NULL DEFAULT '{}',
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.workspace_conversations TO authenticated;
GRANT ALL ON public.workspace_conversations TO service_role;

ALTER TABLE public.workspace_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own workspace conversations"
  ON public.workspace_conversations FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER trg_workspace_conv_updated
BEFORE UPDATE ON public.workspace_conversations
FOR EACH ROW EXECUTE FUNCTION public.set_workspace_notes_updated_at();

CREATE INDEX idx_workspace_conv_user ON public.workspace_conversations(user_id, updated_at DESC);
