
-- Drop old structure
DROP FUNCTION IF EXISTS public.create_class(text,text,text) CASCADE;
DROP FUNCTION IF EXISTS public.teacher_list_classes() CASCADE;
DROP FUNCTION IF EXISTS public.teacher_class_detail(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.student_list_classes() CASCADE;
DROP FUNCTION IF EXISTS public.is_class_teacher(uuid,uuid) CASCADE;
DROP FUNCTION IF EXISTS public.is_class_member(uuid,uuid) CASCADE;
DROP FUNCTION IF EXISTS public.regenerate_class_code(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.teacher_create_assignment(uuid,text,text,text,text,jsonb,timestamptz) CASCADE;
DROP FUNCTION IF EXISTS public.teacher_assignment_stats(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.student_submit_assignment(uuid,integer,jsonb) CASCADE;
DROP TABLE IF EXISTS public.assignment_submissions CASCADE;
DROP TABLE IF EXISTS public.assignments CASCADE;
DROP TABLE IF EXISTS public.class_members CASCADE;
DROP TABLE IF EXISTS public.classes CASCADE;

-- New classes table: admin-created, level + serie + groupe
CREATE TABLE public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level text NOT NULL,                -- Sixième, Cinquième, ..., Terminale
  serie text,                         -- S1, S2, L, L1, ES, ... (optional)
  groupe text,                        -- A, B, C, ... (optional)
  name text NOT NULL,                 -- composed name e.g. "Terminale S2 A"
  school text,
  invite_code text NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Many teachers per class (one row per teacher+subject)
CREATE TABLE public.class_teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL,
  subject text NOT NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(class_id, teacher_id, subject)
);
CREATE INDEX idx_class_teachers_teacher ON public.class_teachers(teacher_id);
CREATE INDEX idx_class_teachers_class ON public.class_teachers(class_id);

-- Students in a class
CREATE TABLE public.class_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_id uuid NOT NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(class_id, student_id)
);
CREATE INDEX idx_class_members_student ON public.class_members(student_id);

-- Assignments
CREATE TABLE public.assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  subject text,
  kind text NOT NULL DEFAULT 'quiz',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  due_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_assignments_class ON public.assignments(class_id);

CREATE TABLE public.assignment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  student_id uuid NOT NULL,
  score integer,
  status text NOT NULL DEFAULT 'submitted',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(assignment_id, student_id)
);

-- Triggers
CREATE TRIGGER trg_classes_updated BEFORE UPDATE ON public.classes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_assignments_updated BEFORE UPDATE ON public.assignments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Helper functions
CREATE OR REPLACE FUNCTION public.is_class_teacher(_class_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.class_teachers WHERE class_id = _class_id AND teacher_id = _user_id);
$$;

CREATE OR REPLACE FUNCTION public.is_class_member(_class_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.class_members WHERE class_id = _class_id AND student_id = _user_id);
$$;

-- RLS
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;

-- classes policies
CREATE POLICY "Admins manage classes" ON public.classes FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Teachers view their classes" ON public.classes FOR SELECT TO authenticated
  USING (public.is_class_teacher(id, auth.uid()));
CREATE POLICY "Students view joined classes" ON public.classes FOR SELECT TO authenticated
  USING (public.is_class_member(id, auth.uid()));

-- class_teachers policies
CREATE POLICY "Admins manage class_teachers" ON public.class_teachers FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Teachers view own assignments to classes" ON public.class_teachers FOR SELECT TO authenticated
  USING (teacher_id = auth.uid() OR public.is_class_member(class_id, auth.uid()));

-- class_members policies
CREATE POLICY "Admins manage class_members" ON public.class_members FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Members visible to class teachers/self" ON public.class_members FOR SELECT TO authenticated
  USING (student_id = auth.uid() OR public.is_class_teacher(class_id, auth.uid()));
CREATE POLICY "Students leave own membership" ON public.class_members FOR DELETE TO authenticated
  USING (student_id = auth.uid());

-- assignments policies
CREATE POLICY "Admins manage assignments" ON public.assignments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Teachers manage own assignments" ON public.assignments FOR ALL TO authenticated
  USING (teacher_id = auth.uid() AND public.is_class_teacher(class_id, auth.uid()))
  WITH CHECK (teacher_id = auth.uid() AND public.is_class_teacher(class_id, auth.uid()));
CREATE POLICY "Students view class assignments" ON public.assignments FOR SELECT TO authenticated
  USING (public.is_class_member(class_id, auth.uid()));

-- assignment_submissions policies
CREATE POLICY "Students manage own submissions" ON public.assignment_submissions FOR ALL TO authenticated
  USING (student_id = auth.uid()) WITH CHECK (student_id = auth.uid());
CREATE POLICY "Teachers view submissions of their classes" ON public.assignment_submissions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.assignments a WHERE a.id = assignment_id AND public.is_class_teacher(a.class_id, auth.uid())));
CREATE POLICY "Admins view all submissions" ON public.assignment_submissions FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin'));

-- Code generator (reuse pattern)
CREATE OR REPLACE FUNCTION public._gen_class_code()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _code text;
BEGIN
  LOOP
    _code := upper(substring(encode(gen_random_bytes(6),'base64') from 1 for 6));
    _code := regexp_replace(_code, '[^A-Z0-9]', 'X', 'g');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.classes WHERE invite_code = _code);
  END LOOP;
  RETURN _code;
END; $$;

-- Compose class name from parts
CREATE OR REPLACE FUNCTION public._compose_class_name(_level text, _serie text, _groupe text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT trim(regexp_replace(
    COALESCE(_level,'') || ' ' || COALESCE(NULLIF(_serie,''),'') || ' ' || COALESCE(NULLIF(_groupe,''),''),
    '\s+', ' ', 'g'
  ));
$$;

-- ADMIN: create class
CREATE OR REPLACE FUNCTION public.admin_create_class(
  _level text, _serie text DEFAULT NULL, _groupe text DEFAULT NULL, _school text DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _id uuid; _code text; _name text;
BEGIN
  IF NOT public.has_role(_uid,'admin') THEN RAISE EXCEPTION 'Admin role required'; END IF;
  IF _level IS NULL OR length(trim(_level))=0 THEN RAISE EXCEPTION 'Level required'; END IF;
  _name := public._compose_class_name(_level, _serie, _groupe);
  _code := public._gen_class_code();
  INSERT INTO public.classes(level, serie, groupe, name, school, invite_code, created_by)
  VALUES (trim(_level), NULLIF(trim(_serie),''), NULLIF(trim(_groupe),''), _name, NULLIF(_school,''), _code, _uid)
  RETURNING id INTO _id;
  RETURN _id;
END; $$;

-- ADMIN: regenerate code
CREATE OR REPLACE FUNCTION public.admin_regenerate_class_code(_class_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _code text;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin role required'; END IF;
  _code := public._gen_class_code();
  UPDATE public.classes SET invite_code = _code, updated_at = now() WHERE id = _class_id;
  RETURN _code;
END; $$;

-- ADMIN: list classes
CREATE OR REPLACE FUNCTION public.admin_list_classes()
RETURNS TABLE(id uuid, name text, level text, serie text, groupe text, school text,
  invite_code text, is_active boolean, teachers_count integer, students_count integer, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin role required'; END IF;
  RETURN QUERY
  SELECT c.id, c.name, c.level, c.serie, c.groupe, c.school, c.invite_code, c.is_active,
    (SELECT COUNT(*)::int FROM public.class_teachers ct WHERE ct.class_id = c.id),
    (SELECT COUNT(*)::int FROM public.class_members cm WHERE cm.class_id = c.id),
    c.created_at
  FROM public.classes c ORDER BY c.created_at DESC;
END; $$;

-- ADMIN: list class teachers
CREATE OR REPLACE FUNCTION public.admin_class_teachers(_class_id uuid)
RETURNS TABLE(id uuid, teacher_id uuid, display_name text, subject text, assigned_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin role required'; END IF;
  RETURN QUERY
  SELECT ct.id, ct.teacher_id, COALESCE(p.display_name,'Enseignant'), ct.subject, ct.assigned_at
  FROM public.class_teachers ct
  LEFT JOIN public.profiles p ON p.user_id = ct.teacher_id
  WHERE ct.class_id = _class_id
  ORDER BY ct.assigned_at DESC;
END; $$;

-- ADMIN: assign teacher
CREATE OR REPLACE FUNCTION public.admin_assign_teacher(_class_id uuid, _teacher_id uuid, _subject text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin role required'; END IF;
  IF NOT public.has_role(_teacher_id,'teacher') THEN RAISE EXCEPTION 'Target user is not a teacher'; END IF;
  IF _subject IS NULL OR length(trim(_subject))=0 THEN RAISE EXCEPTION 'Subject required'; END IF;
  INSERT INTO public.class_teachers(class_id, teacher_id, subject)
  VALUES (_class_id, _teacher_id, trim(_subject))
  ON CONFLICT (class_id, teacher_id, subject) DO UPDATE SET assigned_at = now()
  RETURNING id INTO _id;
  RETURN _id;
END; $$;

-- ADMIN: remove teacher
CREATE OR REPLACE FUNCTION public.admin_remove_teacher(_link_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin role required'; END IF;
  DELETE FROM public.class_teachers WHERE id = _link_id;
END; $$;

-- ADMIN: search teachers
CREATE OR REPLACE FUNCTION public.admin_search_teachers(_q text DEFAULT '')
RETURNS TABLE(user_id uuid, display_name text, school text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin role required'; END IF;
  RETURN QUERY
  SELECT p.user_id, COALESCE(p.display_name,'Enseignant'), COALESCE(p.school,'')
  FROM public.profiles p
  JOIN public.user_roles ur ON ur.user_id = p.user_id AND ur.role = 'teacher'
  WHERE _q = '' OR p.display_name ILIKE '%' || _q || '%' OR p.school ILIKE '%' || _q || '%'
  ORDER BY p.display_name ASC
  LIMIT 50;
END; $$;

-- TEACHER: list own classes
CREATE OR REPLACE FUNCTION public.teacher_list_classes()
RETURNS TABLE(id uuid, name text, level text, serie text, groupe text, school text,
  invite_code text, is_active boolean, my_subjects text[],
  students_count integer, assignments_count integer, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF NOT (public.has_role(_uid,'teacher') OR public.has_role(_uid,'admin')) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  RETURN QUERY
  SELECT c.id, c.name, c.level, c.serie, c.groupe, c.school, c.invite_code, c.is_active,
    ARRAY(SELECT ct2.subject FROM public.class_teachers ct2 WHERE ct2.class_id = c.id AND ct2.teacher_id = _uid),
    (SELECT COUNT(*)::int FROM public.class_members cm WHERE cm.class_id = c.id),
    (SELECT COUNT(*)::int FROM public.assignments a WHERE a.class_id = c.id),
    c.created_at
  FROM public.classes c
  WHERE EXISTS (SELECT 1 FROM public.class_teachers ct WHERE ct.class_id = c.id AND ct.teacher_id = _uid)
     OR public.has_role(_uid,'admin')
  ORDER BY c.created_at DESC;
END; $$;

-- TEACHER: class detail (students)
CREATE OR REPLACE FUNCTION public.teacher_class_detail(_class_id uuid)
RETURNS TABLE(student_id uuid, display_name text, joined_at timestamptz,
  total_xp integer, avg_score integer, sessions_14d integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF NOT (public.is_class_teacher(_class_id,_uid) OR public.has_role(_uid,'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  RETURN QUERY
  SELECT cm.student_id, COALESCE(p.display_name,'Élève'), cm.joined_at,
    COALESCE(l.total_xp,0),
    COALESCE((SELECT ROUND(AVG(b.player_score::numeric*100/NULLIF(b.total_questions,0)))::int
              FROM public.battles b WHERE b.player_id = cm.student_id AND b.status='completed'),0),
    (SELECT COUNT(*)::int FROM public.learning_sessions ls
       WHERE ls.user_id = cm.student_id AND ls.occurred_at >= now() - interval '14 days')
  FROM public.class_members cm
  LEFT JOIN public.profiles p ON p.user_id = cm.student_id
  LEFT JOIN public.leaderboard l ON l.user_id = cm.student_id
  WHERE cm.class_id = _class_id
  ORDER BY l.total_xp DESC NULLS LAST;
END; $$;

-- STUDENT: list classes
CREATE OR REPLACE FUNCTION public.student_list_classes()
RETURNS TABLE(id uuid, name text, level text, serie text, groupe text,
  teachers text[], joined_at timestamptz, pending_assignments integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  RETURN QUERY
  SELECT c.id, c.name, c.level, c.serie, c.groupe,
    ARRAY(SELECT DISTINCT COALESCE(p.display_name,'Enseignant') || ' (' || ct.subject || ')'
          FROM public.class_teachers ct
          LEFT JOIN public.profiles p ON p.user_id = ct.teacher_id
          WHERE ct.class_id = c.id),
    cm.joined_at,
    (SELECT COUNT(*)::int FROM public.assignments a
       LEFT JOIN public.assignment_submissions s ON s.assignment_id = a.id AND s.student_id = _uid
       WHERE a.class_id = c.id AND s.id IS NULL)
  FROM public.class_members cm
  JOIN public.classes c ON c.id = cm.class_id
  WHERE cm.student_id = _uid
  ORDER BY cm.joined_at DESC;
END; $$;

-- STUDENT: join class
CREATE OR REPLACE FUNCTION public.student_join_class(_code text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _class_id uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT id INTO _class_id FROM public.classes
    WHERE invite_code = upper(trim(_code)) AND is_active = true LIMIT 1;
  IF _class_id IS NULL THEN RAISE EXCEPTION 'Invalid code'; END IF;
  INSERT INTO public.class_members(class_id, student_id) VALUES (_class_id, _uid)
    ON CONFLICT (class_id, student_id) DO NOTHING;
  RETURN _class_id;
END; $$;

-- TEACHER: create assignment
CREATE OR REPLACE FUNCTION public.teacher_create_assignment(
  _class_id uuid, _title text, _description text DEFAULT NULL,
  _subject text DEFAULT NULL, _kind text DEFAULT 'quiz',
  _payload jsonb DEFAULT '{}'::jsonb, _due_at timestamptz DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _id uuid;
BEGIN
  IF NOT (public.is_class_teacher(_class_id,_uid) OR public.has_role(_uid,'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF _title IS NULL OR length(trim(_title))=0 OR length(_title)>120 THEN RAISE EXCEPTION 'Invalid title'; END IF;
  INSERT INTO public.assignments(class_id, teacher_id, title, description, subject, kind, payload, due_at)
  VALUES (_class_id, _uid, trim(_title), _description, NULLIF(_subject,''),
          COALESCE(_kind,'quiz'), COALESCE(_payload,'{}'::jsonb), _due_at)
  RETURNING id INTO _id;
  RETURN _id;
END; $$;

-- STUDENT: submit assignment
CREATE OR REPLACE FUNCTION public.student_submit_assignment(
  _assignment_id uuid, _score integer DEFAULT NULL, _payload jsonb DEFAULT '{}'::jsonb
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _id uuid; _class uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT class_id INTO _class FROM public.assignments WHERE id = _assignment_id;
  IF _class IS NULL THEN RAISE EXCEPTION 'Assignment not found'; END IF;
  IF NOT public.is_class_member(_class,_uid) THEN RAISE EXCEPTION 'Not a class member'; END IF;
  IF _score IS NOT NULL AND (_score<0 OR _score>100) THEN RAISE EXCEPTION 'Invalid score'; END IF;
  INSERT INTO public.assignment_submissions(assignment_id, student_id, score, payload, status)
  VALUES (_assignment_id, _uid, _score, COALESCE(_payload,'{}'::jsonb), 'submitted')
  ON CONFLICT (assignment_id, student_id) DO UPDATE
    SET score = EXCLUDED.score, payload = EXCLUDED.payload, submitted_at = now(), status = 'submitted'
  RETURNING id INTO _id;
  RETURN _id;
END; $$;

-- TEACHER: assignment stats
CREATE OR REPLACE FUNCTION public.teacher_assignment_stats(_class_id uuid)
RETURNS TABLE(assignment_id uuid, title text, subject text, kind text, due_at timestamptz,
  mine boolean, submissions_count integer, students_count integer, avg_score integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF NOT (public.is_class_teacher(_class_id,_uid) OR public.has_role(_uid,'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  RETURN QUERY
  SELECT a.id, a.title, a.subject, a.kind, a.due_at, (a.teacher_id = _uid),
    (SELECT COUNT(*)::int FROM public.assignment_submissions s WHERE s.assignment_id = a.id),
    (SELECT COUNT(*)::int FROM public.class_members cm WHERE cm.class_id = a.class_id),
    COALESCE((SELECT ROUND(AVG(s.score))::int FROM public.assignment_submissions s
              WHERE s.assignment_id = a.id AND s.score IS NOT NULL),0)
  FROM public.assignments a
  WHERE a.class_id = _class_id
  ORDER BY a.created_at DESC;
END; $$;
