
-- Tables d'abord, policies ensuite
CREATE TABLE public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL,
  name text NOT NULL,
  subject text,
  level text DEFAULT 'Terminale',
  invite_code text NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_classes_teacher ON public.classes(teacher_id);

CREATE TABLE public.class_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_id uuid NOT NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(class_id, student_id)
);
CREATE INDEX idx_class_members_student ON public.class_members(student_id);
CREATE INDEX idx_class_members_class ON public.class_members(class_id);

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
CREATE INDEX idx_subm_assignment ON public.assignment_submissions(assignment_id);
CREATE INDEX idx_subm_student ON public.assignment_submissions(student_id);

-- Security definer helper to avoid RLS recursion
CREATE OR REPLACE FUNCTION public.is_class_member(_class_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.class_members WHERE class_id = _class_id AND student_id = _user_id);
$$;

CREATE OR REPLACE FUNCTION public.is_class_teacher(_class_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.classes WHERE id = _class_id AND teacher_id = _user_id);
$$;

ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers manage own classes" ON public.classes FOR ALL TO authenticated
USING (auth.uid() = teacher_id OR public.has_role(auth.uid(),'admin'))
WITH CHECK (auth.uid() = teacher_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Students view classes they joined" ON public.classes FOR SELECT TO authenticated
USING (public.is_class_member(id, auth.uid()));
CREATE TRIGGER trg_classes_updated BEFORE UPDATE ON public.classes
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.class_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View class members" ON public.class_members FOR SELECT TO authenticated
USING (public.is_class_teacher(class_id, auth.uid()) OR auth.uid() = student_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Delete class members" ON public.class_members FOR DELETE TO authenticated
USING (public.is_class_teacher(class_id, auth.uid()) OR auth.uid() = student_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "No direct insert class_members" ON public.class_members FOR INSERT TO authenticated WITH CHECK (false);
CREATE POLICY "No direct update class_members" ON public.class_members FOR UPDATE TO authenticated USING (false) WITH CHECK (false);

ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers manage own assignments" ON public.assignments FOR ALL TO authenticated
USING (auth.uid() = teacher_id OR public.has_role(auth.uid(),'admin'))
WITH CHECK (auth.uid() = teacher_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Students view class assignments" ON public.assignments FOR SELECT TO authenticated
USING (public.is_class_member(class_id, auth.uid()));
CREATE TRIGGER trg_assignments_updated BEFORE UPDATE ON public.assignments
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage own submissions" ON public.assignment_submissions FOR ALL TO authenticated
USING (auth.uid() = student_id OR public.has_role(auth.uid(),'admin'))
WITH CHECK (auth.uid() = student_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Teachers view submissions" ON public.assignment_submissions FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.assignments a WHERE a.id = assignment_id AND a.teacher_id = auth.uid())
       OR public.has_role(auth.uid(),'admin'));

-- RPCs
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

CREATE OR REPLACE FUNCTION public.create_class(_name text, _subject text DEFAULT NULL, _level text DEFAULT 'Terminale')
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _id uuid; _code text;
BEGIN
  IF NOT (public.has_role(_uid,'teacher') OR public.has_role(_uid,'admin')) THEN
    RAISE EXCEPTION 'Teacher role required';
  END IF;
  IF _name IS NULL OR length(trim(_name))=0 OR length(_name) > 80 THEN
    RAISE EXCEPTION 'Invalid name';
  END IF;
  _code := public._gen_class_code();
  INSERT INTO public.classes(teacher_id, name, subject, level, invite_code)
  VALUES (_uid, trim(_name), NULLIF(_subject,''), COALESCE(_level,'Terminale'), _code)
  RETURNING id INTO _id;
  RETURN _id;
END; $$;

CREATE OR REPLACE FUNCTION public.regenerate_class_code(_class_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _code text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.classes WHERE id = _class_id AND (teacher_id = _uid OR public.has_role(_uid,'admin'))) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  _code := public._gen_class_code();
  UPDATE public.classes SET invite_code = _code, updated_at = now() WHERE id = _class_id;
  RETURN _code;
END; $$;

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

CREATE OR REPLACE FUNCTION public.teacher_list_classes()
RETURNS TABLE(id uuid, name text, subject text, level text, invite_code text, is_active boolean, students_count integer, assignments_count integer, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF NOT (public.has_role(_uid,'teacher') OR public.has_role(_uid,'admin')) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  RETURN QUERY
  SELECT c.id, c.name, c.subject, c.level, c.invite_code, c.is_active,
    (SELECT COUNT(*)::int FROM public.class_members cm WHERE cm.class_id = c.id),
    (SELECT COUNT(*)::int FROM public.assignments a WHERE a.class_id = c.id),
    c.created_at
  FROM public.classes c
  WHERE c.teacher_id = _uid OR public.has_role(_uid,'admin')
  ORDER BY c.created_at DESC;
END; $$;

CREATE OR REPLACE FUNCTION public.teacher_class_detail(_class_id uuid)
RETURNS TABLE(student_id uuid, display_name text, joined_at timestamptz, total_xp integer, avg_score integer, sessions_14d integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.classes WHERE id = _class_id AND (teacher_id = _uid OR public.has_role(_uid,'admin'))) THEN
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

CREATE OR REPLACE FUNCTION public.student_list_classes()
RETURNS TABLE(id uuid, name text, subject text, level text, teacher_name text, joined_at timestamptz, pending_assignments integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  RETURN QUERY
  SELECT c.id, c.name, c.subject, c.level,
    COALESCE(p.display_name,'Enseignant'),
    cm.joined_at,
    (SELECT COUNT(*)::int FROM public.assignments a
       LEFT JOIN public.assignment_submissions s ON s.assignment_id = a.id AND s.student_id = _uid
       WHERE a.class_id = c.id AND s.id IS NULL)
  FROM public.class_members cm
  JOIN public.classes c ON c.id = cm.class_id
  LEFT JOIN public.profiles p ON p.user_id = c.teacher_id
  WHERE cm.student_id = _uid
  ORDER BY cm.joined_at DESC;
END; $$;

CREATE OR REPLACE FUNCTION public.teacher_create_assignment(
  _class_id uuid, _title text, _description text DEFAULT NULL,
  _subject text DEFAULT NULL, _kind text DEFAULT 'quiz',
  _payload jsonb DEFAULT '{}'::jsonb, _due_at timestamptz DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.classes WHERE id = _class_id AND (teacher_id = _uid OR public.has_role(_uid,'admin'))) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF _title IS NULL OR length(trim(_title))=0 OR length(_title) > 120 THEN RAISE EXCEPTION 'Invalid title'; END IF;
  INSERT INTO public.assignments(class_id, teacher_id, title, description, subject, kind, payload, due_at)
  VALUES (_class_id, _uid, trim(_title), _description, NULLIF(_subject,''), COALESCE(_kind,'quiz'), COALESCE(_payload,'{}'::jsonb), _due_at)
  RETURNING id INTO _id;
  RETURN _id;
END; $$;

CREATE OR REPLACE FUNCTION public.student_submit_assignment(_assignment_id uuid, _score integer DEFAULT NULL, _payload jsonb DEFAULT '{}'::jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _id uuid; _class uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT class_id INTO _class FROM public.assignments WHERE id = _assignment_id;
  IF _class IS NULL THEN RAISE EXCEPTION 'Assignment not found'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.class_members WHERE class_id = _class AND student_id = _uid) THEN
    RAISE EXCEPTION 'Not a class member';
  END IF;
  IF _score IS NOT NULL AND (_score < 0 OR _score > 100) THEN RAISE EXCEPTION 'Invalid score'; END IF;
  INSERT INTO public.assignment_submissions(assignment_id, student_id, score, payload, status)
  VALUES (_assignment_id, _uid, _score, COALESCE(_payload,'{}'::jsonb), 'submitted')
  ON CONFLICT (assignment_id, student_id) DO UPDATE
    SET score = EXCLUDED.score, payload = EXCLUDED.payload, submitted_at = now(), status = 'submitted'
  RETURNING id INTO _id;
  RETURN _id;
END; $$;

CREATE OR REPLACE FUNCTION public.teacher_assignment_stats(_class_id uuid)
RETURNS TABLE(assignment_id uuid, title text, kind text, due_at timestamptz, submissions_count integer, students_count integer, avg_score integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.classes WHERE id = _class_id AND (teacher_id = _uid OR public.has_role(_uid,'admin'))) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  RETURN QUERY
  SELECT a.id, a.title, a.kind, a.due_at,
    (SELECT COUNT(*)::int FROM public.assignment_submissions s WHERE s.assignment_id = a.id),
    (SELECT COUNT(*)::int FROM public.class_members cm WHERE cm.class_id = a.class_id),
    COALESCE((SELECT ROUND(AVG(s.score))::int FROM public.assignment_submissions s WHERE s.assignment_id = a.id AND s.score IS NOT NULL),0)
  FROM public.assignments a
  WHERE a.class_id = _class_id
  ORDER BY a.created_at DESC;
END; $$;
