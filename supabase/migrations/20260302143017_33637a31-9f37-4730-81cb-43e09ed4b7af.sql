
-- Fix: Set view to SECURITY INVOKER so it respects the querying user's RLS policies
ALTER VIEW public.leaderboard_public SET (security_invoker = on);
