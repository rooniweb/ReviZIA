
CREATE TABLE IF NOT EXISTS public.immersive_badges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chapter_id TEXT NOT NULL,
  badge_type TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, chapter_id, badge_type)
);

GRANT SELECT, INSERT ON public.immersive_badges TO authenticated;
GRANT ALL ON public.immersive_badges TO service_role;

ALTER TABLE public.immersive_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own immersive badges"
  ON public.immersive_badges FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own immersive badges"
  ON public.immersive_badges FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Public read badges for leaderboards"
  ON public.immersive_badges FOR SELECT
  TO authenticated
  USING (true);

CREATE INDEX IF NOT EXISTS idx_immersive_badges_user ON public.immersive_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_immersive_badges_chapter ON public.immersive_badges(chapter_id);

CREATE OR REPLACE FUNCTION public.award_immersive_badge(
  _chapter_id TEXT,
  _badge_type TEXT,
  _metadata JSONB DEFAULT '{}'::jsonb
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid UUID := auth.uid();
  _inserted BOOLEAN := false;
BEGIN
  IF _uid IS NULL THEN RETURN false; END IF;
  INSERT INTO public.immersive_badges (user_id, chapter_id, badge_type, metadata)
  VALUES (_uid, _chapter_id, _badge_type, COALESCE(_metadata, '{}'::jsonb))
  ON CONFLICT (user_id, chapter_id, badge_type) DO NOTHING
  RETURNING true INTO _inserted;
  RETURN COALESCE(_inserted, false);
END;
$$;

GRANT EXECUTE ON FUNCTION public.award_immersive_badge(TEXT, TEXT, JSONB) TO authenticated;
