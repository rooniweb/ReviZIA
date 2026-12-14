
-- 1. Fix leaderboard public exposure
DROP POLICY IF EXISTS "Anyone can view leaderboard" ON public.leaderboard;
CREATE POLICY "Authenticated users can view leaderboard"
ON public.leaderboard FOR SELECT
TO authenticated
USING (true);

-- 2. Create user_roles table for proper role management
CREATE TYPE public.app_role AS ENUM ('admin', 'teacher', 'student');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage roles"
ON public.user_roles FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Backfill existing roles from profiles
INSERT INTO public.user_roles (user_id, role)
SELECT user_id, 
  CASE 
    WHEN role = 'admin' THEN 'admin'::public.app_role
    WHEN role = 'teacher' THEN 'teacher'::public.app_role
    ELSE 'student'::public.app_role
  END
FROM public.profiles
ON CONFLICT (user_id, role) DO NOTHING;

-- 3. Lock down profiles.role: prevent users from changing their own role
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (
  auth.uid() = user_id
  AND role = (SELECT role FROM public.profiles WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND role = 'student');

-- 4. Length constraints for input validation
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_display_name_length CHECK (display_name IS NULL OR char_length(display_name) BETWEEN 1 AND 50),
  ADD CONSTRAINT profiles_school_length CHECK (school IS NULL OR char_length(school) BETWEEN 1 AND 100);

ALTER TABLE public.leaderboard
  ADD CONSTRAINT leaderboard_display_name_length CHECK (char_length(display_name) BETWEEN 1 AND 50),
  ADD CONSTRAINT leaderboard_school_length CHECK (school IS NULL OR char_length(school) BETWEEN 1 AND 100);

-- 5. Sanitize handle_new_user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  raw_name text;
  safe_name text;
BEGIN
  raw_name := NEW.raw_user_meta_data->>'display_name';
  safe_name := COALESCE(
    NULLIF(TRIM(REGEXP_REPLACE(raw_name, '[<>"''`;\\]', '', 'g')), ''),
    SPLIT_PART(NEW.email, '@', 1)
  );
  safe_name := LEFT(safe_name, 50);

  INSERT INTO public.profiles (user_id, display_name)
  VALUES (NEW.id, safe_name);

  -- Default student role in user_roles
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;
