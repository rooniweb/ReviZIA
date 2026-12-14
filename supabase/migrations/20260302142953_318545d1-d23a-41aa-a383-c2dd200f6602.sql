
-- Create a secure view that exposes leaderboard data without user_id for public consumption
-- but includes a flag for the current user
CREATE OR REPLACE VIEW public.leaderboard_public AS
SELECT
  id,
  display_name,
  COALESCE(class_name, 'Terminale S') as class_name,
  COALESCE(school, 'Lycée Seydina Limamoulaye') as school,
  COALESCE(region, 'Dakar') as region,
  COALESCE(total_xp, 0) as total_xp,
  COALESCE(battles_won, 0) as battles_won,
  COALESCE(battles_played, 0) as battles_played,
  bot_id,
  -- Only reveal if this entry belongs to the current authenticated user
  CASE WHEN user_id = auth.uid() THEN true ELSE false END as is_current_user
FROM public.leaderboard;
