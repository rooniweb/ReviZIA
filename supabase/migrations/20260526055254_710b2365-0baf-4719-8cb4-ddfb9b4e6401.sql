-- 1) Add school_admin to app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'school_admin';

-- 2) Schools table
CREATE TABLE IF NOT EXISTS public.schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  type text NOT NULL DEFAULT 'lycee',
  city text,
  region text,
  address text,
  logo_url text,
  is_verified boolean NOT NULL DEFAULT false,
  verified_at timestamptz,
  verified_by uuid,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_schools_verified ON public.schools(is_verified);
CREATE INDEX IF NOT EXISTS idx_schools_city ON public.schools(city);

CREATE TRIGGER trg_schools_updated_at
  BEFORE UPDATE ON public.schools
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;

-- 3) school_admins link
CREATE TABLE IF NOT EXISTS public.school_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  title text NOT NULL DEFAULT 'proviseur', -- proviseur | censeur | responsable_pedagogique
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(school_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_school_admins_user ON public.school_admins(user_id);
CREATE INDEX IF NOT EXISTS idx_school_admins_school ON public.school_admins(school_id);

ALTER TABLE public.school_admins ENABLE ROW LEVEL SECURITY;

-- 4) Add school_id to classes and profiles
ALTER TABLE public.classes ADD COLUMN IF NOT EXISTS school_id uuid REFERENCES public.schools(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_classes_school_id ON public.classes(school_id);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS school_id uuid REFERENCES public.schools(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_school_id ON public.profiles(school_id);

-- 5) Helper: is_school_admin
CREATE OR REPLACE FUNCTION public.is_school_admin(_school_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.school_admins sa
    JOIN public.schools s ON s.id = sa.school_id
    WHERE sa.school_id = _school_id AND sa.user_id = _user_id AND s.is_verified = true
  );
$$;

-- 6) Helper: gen school code
CREATE OR REPLACE FUNCTION public._gen_school_code()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _code text;
BEGIN
  LOOP
    _code := 'SCH-' || upper(substring(encode(gen_random_bytes(4),'base64') from 1 for 5));
    _code := regexp_replace(_code, '[^A-Z0-9-]', 'X', 'g');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.schools WHERE code = _code);
  END LOOP;
  RETURN _code;
END; $$;

-- 7) RLS: schools
CREATE POLICY "Super admins manage schools" ON public.schools
  FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin'))
  WITH CHECK (has_role(auth.uid(),'admin'));

CREATE POLICY "School admins view own school" ON public.schools
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.school_admins sa WHERE sa.school_id = schools.id AND sa.user_id = auth.uid()));

CREATE POLICY "Verified schools visible to authenticated" ON public.schools
  FOR SELECT TO authenticated
  USING (is_verified = true);

-- 8) RLS: school_admins
CREATE POLICY "Super admins manage school_admins" ON public.school_admins
  FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin'))
  WITH CHECK (has_role(auth.uid(),'admin'));

CREATE POLICY "School admins view own links" ON public.school_admins
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- 9) Extend classes RLS for school_admins
CREATE POLICY "School admins manage classes of their school" ON public.classes
  FOR ALL TO authenticated
  USING (school_id IS NOT NULL AND public.is_school_admin(school_id, auth.uid()))
  WITH CHECK (school_id IS NOT NULL AND public.is_school_admin(school_id, auth.uid()));

-- Extend class_teachers / class_members for school admin scope
CREATE POLICY "School admins manage class_teachers in own school" ON public.class_teachers
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.classes c WHERE c.id = class_teachers.class_id AND c.school_id IS NOT NULL AND public.is_school_admin(c.school_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.classes c WHERE c.id = class_teachers.class_id AND c.school_id IS NOT NULL AND public.is_school_admin(c.school_id, auth.uid())));

CREATE POLICY "School admins manage class_members in own school" ON public.class_members
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.classes c WHERE c.id = class_members.class_id AND c.school_id IS NOT NULL AND public.is_school_admin(c.school_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.classes c WHERE c.id = class_members.class_id AND c.school_id IS NOT NULL AND public.is_school_admin(c.school_id, auth.uid())));

-- 10) RPC: super-admin create school (verified immediately) and optionally attach a proviseur
CREATE OR REPLACE FUNCTION public.admin_create_school(
  _name text, _type text DEFAULT 'lycee', _city text DEFAULT NULL, _region text DEFAULT NULL,
  _address text DEFAULT NULL, _proviseur_id uuid DEFAULT NULL, _proviseur_title text DEFAULT 'proviseur'
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid; _code text;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Super admin required'; END IF;
  IF _name IS NULL OR length(trim(_name)) = 0 THEN RAISE EXCEPTION 'Name required'; END IF;
  _code := public._gen_school_code();
  INSERT INTO public.schools(name, code, type, city, region, address, is_verified, verified_at, verified_by, created_by)
  VALUES (trim(_name), _code, COALESCE(NULLIF(trim(_type),''),'lycee'), NULLIF(_city,''), NULLIF(_region,''), NULLIF(_address,''),
          true, now(), auth.uid(), auth.uid())
  RETURNING id INTO _id;

  IF _proviseur_id IS NOT NULL THEN
    INSERT INTO public.school_admins(school_id, user_id, title)
    VALUES (_id, _proviseur_id, COALESCE(NULLIF(trim(_proviseur_title),''),'proviseur'))
    ON CONFLICT (school_id, user_id) DO NOTHING;
    INSERT INTO public.user_roles(user_id, role) VALUES (_proviseur_id, 'school_admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN _id;
END; $$;

-- 11) RPC: self-register a school (proviseur), pending verification
CREATE OR REPLACE FUNCTION public.register_school_request(
  _name text, _type text DEFAULT 'lycee', _city text DEFAULT NULL, _region text DEFAULT NULL,
  _address text DEFAULT NULL, _title text DEFAULT 'proviseur'
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _id uuid; _code text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _name IS NULL OR length(trim(_name)) = 0 THEN RAISE EXCEPTION 'Name required'; END IF;
  -- limit one pending request per user
  IF EXISTS (
    SELECT 1 FROM public.schools s
    JOIN public.school_admins sa ON sa.school_id = s.id
    WHERE sa.user_id = _uid AND s.is_verified = false
  ) THEN
    RAISE EXCEPTION 'You already have a pending school request';
  END IF;
  _code := public._gen_school_code();
  INSERT INTO public.schools(name, code, type, city, region, address, is_verified, created_by)
  VALUES (trim(_name), _code, COALESCE(NULLIF(trim(_type),''),'lycee'), NULLIF(_city,''), NULLIF(_region,''), NULLIF(_address,''), false, _uid)
  RETURNING id INTO _id;
  INSERT INTO public.school_admins(school_id, user_id, title)
  VALUES (_id, _uid, COALESCE(NULLIF(trim(_title),''),'proviseur'));
  -- Grant pending school_admin role; effective only once verified (is_school_admin checks is_verified)
  INSERT INTO public.user_roles(user_id, role) VALUES (_uid, 'school_admin')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN _id;
END; $$;

-- 12) RPC: super-admin verify / unverify
CREATE OR REPLACE FUNCTION public.admin_verify_school(_school_id uuid, _approve boolean DEFAULT true)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Super admin required'; END IF;
  UPDATE public.schools SET
    is_verified = _approve,
    verified_at = CASE WHEN _approve THEN now() ELSE NULL END,
    verified_by = CASE WHEN _approve THEN auth.uid() ELSE NULL END,
    updated_at = now()
  WHERE id = _school_id;
END; $$;

-- 13) RPC: list schools (super-admin)
CREATE OR REPLACE FUNCTION public.admin_list_schools(_only_pending boolean DEFAULT false)
RETURNS TABLE(id uuid, name text, code text, type text, city text, region text, is_verified boolean,
              admins_count int, classes_count int, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Super admin required'; END IF;
  RETURN QUERY
  SELECT s.id, s.name, s.code, s.type, s.city, s.region, s.is_verified,
    (SELECT COUNT(*)::int FROM public.school_admins sa WHERE sa.school_id = s.id),
    (SELECT COUNT(*)::int FROM public.classes c WHERE c.school_id = s.id),
    s.created_at
  FROM public.schools s
  WHERE (_only_pending = false OR s.is_verified = false)
  ORDER BY s.is_verified ASC, s.created_at DESC;
END; $$;

-- 14) RPC: list my schools (school_admin)
CREATE OR REPLACE FUNCTION public.my_schools()
RETURNS TABLE(id uuid, name text, code text, type text, city text, region text, is_verified boolean, title text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  RETURN QUERY
  SELECT s.id, s.name, s.code, s.type, s.city, s.region, s.is_verified, sa.title
  FROM public.school_admins sa
  JOIN public.schools s ON s.id = sa.school_id
  WHERE sa.user_id = _uid
  ORDER BY s.created_at DESC;
END; $$;

-- 15) RPC: school_admin create class (scoped)
CREATE OR REPLACE FUNCTION public.school_admin_create_class(
  _school_id uuid, _level text, _serie text DEFAULT NULL, _groupe text DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _id uuid; _code text; _name text; _school_name text;
BEGIN
  IF NOT (public.is_school_admin(_school_id, _uid) OR public.has_role(_uid,'admin')) THEN
    RAISE EXCEPTION 'Not authorized for this school';
  END IF;
  IF _level IS NULL OR length(trim(_level)) = 0 THEN RAISE EXCEPTION 'Level required'; END IF;
  SELECT name INTO _school_name FROM public.schools WHERE id = _school_id;
  _name := public._compose_class_name(_level, _serie, _groupe);
  _code := public._gen_class_code();
  INSERT INTO public.classes(level, serie, groupe, name, school, school_id, invite_code, created_by)
  VALUES (trim(_level), NULLIF(trim(_serie),''), NULLIF(trim(_groupe),''), _name, _school_name, _school_id, _code, _uid)
  RETURNING id INTO _id;
  RETURN _id;
END; $$;

-- 16) RPC: list classes for a school admin
CREATE OR REPLACE FUNCTION public.school_admin_list_classes(_school_id uuid)
RETURNS TABLE(id uuid, name text, level text, serie text, groupe text, invite_code text, is_active boolean,
              teachers_count int, students_count int, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.is_school_admin(_school_id, auth.uid()) OR public.has_role(auth.uid(),'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  RETURN QUERY
  SELECT c.id, c.name, c.level, c.serie, c.groupe, c.invite_code, c.is_active,
    (SELECT COUNT(*)::int FROM public.class_teachers ct WHERE ct.class_id = c.id),
    (SELECT COUNT(*)::int FROM public.class_members cm WHERE cm.class_id = c.id),
    c.created_at
  FROM public.classes c
  WHERE c.school_id = _school_id
  ORDER BY c.created_at DESC;
END; $$;

-- 17) RPC: search teachers in a school
CREATE OR REPLACE FUNCTION public.school_admin_search_teachers(_school_id uuid, _q text DEFAULT '')
RETURNS TABLE(user_id uuid, display_name text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.is_school_admin(_school_id, auth.uid()) OR public.has_role(auth.uid(),'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  RETURN QUERY
  SELECT p.user_id, COALESCE(p.display_name,'Enseignant')
  FROM public.profiles p
  JOIN public.user_roles ur ON ur.user_id = p.user_id AND ur.role = 'teacher'
  WHERE p.school_id = _school_id
    AND (_q = '' OR p.display_name ILIKE '%'||_q||'%')
  ORDER BY p.display_name ASC
  LIMIT 50;
END; $$;

-- 18) RPC: attach a teacher to a school (school admin or super-admin)
CREATE OR REPLACE FUNCTION public.school_admin_attach_teacher(_school_id uuid, _teacher_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.is_school_admin(_school_id, auth.uid()) OR public.has_role(auth.uid(),'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF NOT public.has_role(_teacher_id,'teacher') THEN RAISE EXCEPTION 'Target user is not a teacher'; END IF;
  UPDATE public.profiles SET school_id = _school_id, updated_at = now() WHERE user_id = _teacher_id;
END; $$;