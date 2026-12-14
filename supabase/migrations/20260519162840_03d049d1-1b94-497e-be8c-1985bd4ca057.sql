
CREATE OR REPLACE FUNCTION public.set_initial_role(_role app_role)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _role = 'admin' THEN RAISE EXCEPTION 'Cannot self-assign admin'; END IF;
  IF _role NOT IN ('parent','teacher','student') THEN RAISE EXCEPTION 'Invalid role'; END IF;

  -- Only allow if user currently has at most the default 'student' role
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _uid AND role <> 'student') THEN
    RAISE EXCEPTION 'Role already set';
  END IF;

  IF _role <> 'student' THEN
    DELETE FROM public.user_roles WHERE user_id = _uid AND role = 'student';
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (_uid, _role)
    ON CONFLICT (user_id, role) DO NOTHING;
END; $$;

REVOKE EXECUTE ON FUNCTION public.set_initial_role(app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_initial_role(app_role) TO authenticated;
