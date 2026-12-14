
ALTER TABLE public.workspace_conversations ADD COLUMN IF NOT EXISTS subject text;
ALTER TABLE public.workspace_notes ADD COLUMN IF NOT EXISTS subject text;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS subject text;
CREATE INDEX IF NOT EXISTS idx_wsc_user_subject ON public.workspace_conversations(user_id, subject);
CREATE INDEX IF NOT EXISTS idx_wsn_user_subject ON public.workspace_notes(user_id, subject);
CREATE INDEX IF NOT EXISTS idx_docs_user_subject ON public.documents(user_id, subject);
