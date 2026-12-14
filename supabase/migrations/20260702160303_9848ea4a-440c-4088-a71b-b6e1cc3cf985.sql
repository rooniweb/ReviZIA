
-- Fix: classes.invite_code exposure
-- Prevent regular authenticated selects from returning invite_code.
-- Privileged flows (teacher/admin/school_admin listings) use SECURITY DEFINER RPCs
-- which bypass column-level GRANTs, so they continue to work.
REVOKE SELECT (invite_code) ON public.classes FROM authenticated;
REVOKE SELECT (invite_code) ON public.classes FROM anon;

-- Fix: offers table has no SELECT policy for non-managers
-- Allow authenticated users to view active offers (needed for purchase UI).
-- Editing remains restricted to pricing managers via existing ALL policy.
CREATE POLICY "Authenticated view active offers"
ON public.offers
FOR SELECT
TO authenticated
USING (is_active = true);
