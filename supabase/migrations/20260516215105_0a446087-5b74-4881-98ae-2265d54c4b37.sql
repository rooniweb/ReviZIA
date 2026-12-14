
-- 1) Length / value constraints (idempotent)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leaderboard_display_name_length') THEN
    ALTER TABLE public.leaderboard ADD CONSTRAINT leaderboard_display_name_length CHECK (char_length(display_name) BETWEEN 1 AND 50);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leaderboard_school_length') THEN
    ALTER TABLE public.leaderboard ADD CONSTRAINT leaderboard_school_length CHECK (school IS NULL OR char_length(school) BETWEEN 1 AND 100);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leaderboard_class_length') THEN
    ALTER TABLE public.leaderboard ADD CONSTRAINT leaderboard_class_length CHECK (class_name IS NULL OR char_length(class_name) BETWEEN 1 AND 50);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leaderboard_region_length') THEN
    ALTER TABLE public.leaderboard ADD CONSTRAINT leaderboard_region_length CHECK (region IS NULL OR char_length(region) BETWEEN 1 AND 50);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leaderboard_xp_nonneg') THEN
    ALTER TABLE public.leaderboard ADD CONSTRAINT leaderboard_xp_nonneg CHECK (total_xp >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leaderboard_battles_played_nonneg') THEN
    ALTER TABLE public.leaderboard ADD CONSTRAINT leaderboard_battles_played_nonneg CHECK (battles_played >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leaderboard_battles_won_valid') THEN
    ALTER TABLE public.leaderboard ADD CONSTRAINT leaderboard_battles_won_valid CHECK (battles_won >= 0 AND battles_won <= battles_played);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leaderboard_user_id_unique') THEN
    ALTER TABLE public.leaderboard ADD CONSTRAINT leaderboard_user_id_unique UNIQUE (user_id);
  END IF;
END $$;

-- 2) Remove direct user writes to leaderboard
DROP POLICY IF EXISTS "Users can update their own entry" ON public.leaderboard;
DROP POLICY IF EXISTS "Users can upsert their own entry" ON public.leaderboard;

-- 3) Trusted SECURITY DEFINER function to record battle results & update leaderboard atomically
CREATE OR REPLACE FUNCTION public.record_battle_result(
  _opponent_bot_id uuid,
  _player_score int,
  _opponent_score int,
  _total_questions int,
  _xp_earned int
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _battle_id uuid;
  _won boolean;
  _name text;
  _school text;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF _player_score < 0 OR _opponent_score < 0
     OR _total_questions <= 0 OR _total_questions > 50
     OR _player_score > _total_questions OR _opponent_score > _total_questions
     OR _xp_earned < 0 OR _xp_earned > 1000 THEN
    RAISE EXCEPTION 'Invalid battle parameters';
  END IF;

  _won := _player_score >= _opponent_score;

  INSERT INTO public.battles (
    player_id, opponent_bot_id, player_score, opponent_score,
    total_questions, xp_earned, status, completed_at
  ) VALUES (
    _uid, _opponent_bot_id, _player_score, _opponent_score,
    _total_questions, _xp_earned, 'completed', now()
  )
  RETURNING id INTO _battle_id;

  SELECT COALESCE(p.display_name, 'Élève'), p.school
    INTO _name, _school
  FROM public.profiles p
  WHERE p.user_id = _uid;

  IF _name IS NULL THEN _name := 'Élève'; END IF;

  INSERT INTO public.leaderboard (
    user_id, display_name, school, class_name, region,
    total_xp, battles_won, battles_played, updated_at
  ) VALUES (
    _uid, LEFT(_name, 50), LEFT(COALESCE(_school, 'Lycée Sergent Malamine Camara'), 100),
    'Terminale S', 'Dakar',
    _xp_earned, CASE WHEN _won THEN 1 ELSE 0 END, 1, now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    total_xp = public.leaderboard.total_xp + EXCLUDED.total_xp,
    battles_won = public.leaderboard.battles_won + EXCLUDED.battles_won,
    battles_played = public.leaderboard.battles_played + EXCLUDED.battles_played,
    display_name = LEFT(_name, 50),
    school = LEFT(COALESCE(_school, public.leaderboard.school), 100),
    updated_at = now();

  RETURN _battle_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_battle_result(uuid,int,int,int,int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_battle_result(uuid,int,int,int,int) TO authenticated;

-- 4) Storage: add UPDATE policy for documents bucket (owner-scoped)
DROP POLICY IF EXISTS "Users can update their own documents in storage" ON storage.objects;
CREATE POLICY "Users can update their own documents in storage"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
