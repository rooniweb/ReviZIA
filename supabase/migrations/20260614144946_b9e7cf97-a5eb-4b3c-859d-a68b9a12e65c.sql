
-- ============ TABLES ============

CREATE TABLE public.lab_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mode text NOT NULL CHECK (mode IN ('A','B','C')),
  subject text NOT NULL,
  topic text,
  level text,
  title text NOT NULL,
  description text,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  origin text NOT NULL DEFAULT 'revizia' CHECK (origin IN ('revizia','prof','promoted_n3')),
  author_id uuid,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','pending_validation','published','rejected')),
  consultations_count int NOT NULL DEFAULT 0,
  avg_rating numeric NOT NULL DEFAULT 0,
  ratings_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lab_modules TO authenticated;
GRANT ALL ON public.lab_modules TO service_role;
ALTER TABLE public.lab_modules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lab_modules_select_published" ON public.lab_modules
  FOR SELECT TO authenticated USING (status = 'published');
CREATE POLICY "lab_modules_select_own" ON public.lab_modules
  FOR SELECT TO authenticated USING (author_id = auth.uid());
CREATE POLICY "lab_modules_insert_own" ON public.lab_modules
  FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid());
CREATE POLICY "lab_modules_update_own_unpublished" ON public.lab_modules
  FOR UPDATE TO authenticated
  USING (author_id = auth.uid() AND status <> 'published')
  WITH CHECK (author_id = auth.uid() AND status <> 'published');
CREATE POLICY "lab_modules_admin_select" ON public.lab_modules
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "lab_modules_admin_update" ON public.lab_modules
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE INDEX lab_modules_status_mode_subject_idx ON public.lab_modules(status, mode, subject);

CREATE TRIGGER trg_lab_modules_updated_at
  BEFORE UPDATE ON public.lab_modules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


CREATE TABLE public.lab_generations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  mode text CHECK (mode IN ('A','B','C')),
  tier text NOT NULL CHECK (tier IN ('N1','N2','N3')),
  module_id uuid REFERENCES public.lab_modules(id) ON DELETE SET NULL,
  subject text,
  topic text,
  params jsonb DEFAULT '{}'::jsonb,
  output jsonb DEFAULT '{}'::jsonb,
  credits_cost int DEFAULT 0,
  latency_ms int DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.lab_generations TO authenticated;
GRANT ALL ON public.lab_generations TO service_role;
ALTER TABLE public.lab_generations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lab_generations_select_own" ON public.lab_generations
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "lab_generations_insert_own" ON public.lab_generations
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE INDEX lab_generations_user_created_idx ON public.lab_generations(user_id, created_at DESC);


CREATE TABLE public.lab_credit_wallets (
  user_id uuid PRIMARY KEY,
  balance int NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.lab_credit_wallets TO authenticated;
GRANT ALL ON public.lab_credit_wallets TO service_role;
ALTER TABLE public.lab_credit_wallets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lab_wallets_select_own" ON public.lab_credit_wallets
  FOR SELECT TO authenticated USING (user_id = auth.uid());


CREATE TABLE public.lab_credit_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  delta int NOT NULL,
  reason text NOT NULL CHECK (reason IN ('purchase','spend','refund','grant')),
  pack text,
  generation_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.lab_credit_transactions TO authenticated;
GRANT ALL ON public.lab_credit_transactions TO service_role;
ALTER TABLE public.lab_credit_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lab_credit_tx_select_own" ON public.lab_credit_transactions
  FOR SELECT TO authenticated USING (user_id = auth.uid());


CREATE TABLE public.lab_royalty_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL,
  module_id uuid REFERENCES public.lab_modules(id) ON DELETE CASCADE,
  generation_id uuid,
  amount_fcfa int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.lab_royalty_ledger TO authenticated;
GRANT ALL ON public.lab_royalty_ledger TO service_role;
ALTER TABLE public.lab_royalty_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lab_royalty_select_own" ON public.lab_royalty_ledger
  FOR SELECT TO authenticated USING (author_id = auth.uid());
CREATE POLICY "lab_royalty_admin_select" ON public.lab_royalty_ledger
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE INDEX lab_royalty_author_idx ON public.lab_royalty_ledger(author_id, created_at DESC);


-- ============ RPC ============

CREATE OR REPLACE FUNCTION public.lab_get_wallet()
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid(); _bal int;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  INSERT INTO public.lab_credit_wallets(user_id, balance)
  VALUES (_uid, 0)
  ON CONFLICT (user_id) DO NOTHING;
  SELECT balance INTO _bal FROM public.lab_credit_wallets WHERE user_id = _uid;
  RETURN COALESCE(_bal, 0);
END; $$;


CREATE OR REPLACE FUNCTION public.lab_list_library(
  _mode text DEFAULT NULL,
  _subject text DEFAULT NULL,
  _topic text DEFAULT NULL
)
RETURNS TABLE (
  id uuid, mode text, subject text, topic text, level text,
  title text, description text, origin text, author_id uuid,
  consultations_count int, avg_rating numeric, ratings_count int,
  published_at timestamptz
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  RETURN QUERY
  SELECT m.id, m.mode, m.subject, m.topic, m.level,
         m.title, m.description, m.origin, m.author_id,
         m.consultations_count, m.avg_rating, m.ratings_count,
         m.published_at
  FROM public.lab_modules m
  WHERE m.status = 'published'
    AND (_mode IS NULL OR m.mode = _mode)
    AND (_subject IS NULL OR m.subject = _subject)
    AND (_topic IS NULL OR m.topic = _topic)
  ORDER BY m.consultations_count DESC, m.published_at DESC NULLS LAST;
END; $$;


CREATE OR REPLACE FUNCTION public.lab_record_consultation(_module_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _m public.lab_modules%ROWTYPE;
  _amount int;
  _gen_id uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT * INTO _m FROM public.lab_modules WHERE id = _module_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Module not found'; END IF;
  IF _m.status <> 'published' THEN RAISE EXCEPTION 'Module not published'; END IF;

  UPDATE public.lab_modules
    SET consultations_count = consultations_count + 1,
        updated_at = now()
    WHERE id = _module_id;

  INSERT INTO public.lab_generations(user_id, mode, tier, module_id, subject, topic, credits_cost)
  VALUES (_uid, _m.mode, 'N1', _module_id, _m.subject, _m.topic, 0)
  RETURNING id INTO _gen_id;

  IF _m.origin = 'prof' AND _m.author_id IS NOT NULL THEN
    _amount := CASE WHEN _m.avg_rating >= 4 THEN 15 ELSE 10 END;
    INSERT INTO public.lab_royalty_ledger(author_id, module_id, generation_id, amount_fcfa)
    VALUES (_m.author_id, _module_id, _gen_id, _amount);
  END IF;
END; $$;


CREATE OR REPLACE FUNCTION public.lab_submit_module(
  _id uuid DEFAULT NULL,
  _mode text DEFAULT NULL,
  _subject text DEFAULT NULL,
  _topic text DEFAULT NULL,
  _level text DEFAULT NULL,
  _title text DEFAULT NULL,
  _description text DEFAULT NULL,
  _content jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid(); _out uuid; _existing public.lab_modules%ROWTYPE;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _mode IS NULL OR _mode NOT IN ('A','B','C') THEN RAISE EXCEPTION 'Invalid mode'; END IF;
  IF _subject IS NULL OR length(trim(_subject)) = 0 THEN RAISE EXCEPTION 'Subject required'; END IF;
  IF _title IS NULL OR length(trim(_title)) = 0 THEN RAISE EXCEPTION 'Title required'; END IF;

  IF _id IS NOT NULL THEN
    SELECT * INTO _existing FROM public.lab_modules WHERE id = _id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Module not found'; END IF;
    IF _existing.author_id <> _uid THEN RAISE EXCEPTION 'Not the author'; END IF;
    IF _existing.status = 'published' THEN RAISE EXCEPTION 'Cannot edit published module'; END IF;
    UPDATE public.lab_modules SET
      mode = _mode,
      subject = _subject,
      topic = NULLIF(_topic,''),
      level = NULLIF(_level,''),
      title = _title,
      description = NULLIF(_description,''),
      content = COALESCE(_content, '{}'::jsonb),
      status = 'draft',
      updated_at = now()
    WHERE id = _id
    RETURNING id INTO _out;
  ELSE
    INSERT INTO public.lab_modules(mode, subject, topic, level, title, description, content, origin, author_id, status)
    VALUES (_mode, _subject, NULLIF(_topic,''), NULLIF(_level,''), _title, NULLIF(_description,''),
            COALESCE(_content,'{}'::jsonb), 'prof', _uid, 'draft')
    RETURNING id INTO _out;
  END IF;
  RETURN _out;
END; $$;


CREATE OR REPLACE FUNCTION public.lab_request_validation(_module_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  UPDATE public.lab_modules
    SET status = 'pending_validation', updated_at = now()
    WHERE id = _module_id AND author_id = _uid AND status = 'draft';
  IF NOT FOUND THEN RAISE EXCEPTION 'Module not eligible for validation'; END IF;
END; $$;


CREATE OR REPLACE FUNCTION public.lab_admin_review_module(_module_id uuid, _approve boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin role required'; END IF;
  IF _approve THEN
    UPDATE public.lab_modules
      SET status = 'published', published_at = now(), updated_at = now()
      WHERE id = _module_id;
  ELSE
    UPDATE public.lab_modules
      SET status = 'rejected', updated_at = now()
      WHERE id = _module_id;
  END IF;
END; $$;
