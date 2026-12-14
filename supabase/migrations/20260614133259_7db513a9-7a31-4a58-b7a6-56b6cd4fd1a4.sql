
-- 1. student_list_assignments
CREATE OR REPLACE FUNCTION public.student_list_assignments(_class_id uuid DEFAULT NULL)
RETURNS TABLE(
  assignment_id uuid,
  class_id uuid,
  class_name text,
  title text,
  description text,
  subject text,
  kind text,
  due_at timestamptz,
  submission_status text,
  my_score int,
  submitted_at timestamptz
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  RETURN QUERY
  SELECT
    a.id,
    a.class_id,
    c.name,
    a.title,
    a.description,
    a.subject,
    a.kind,
    a.due_at,
    COALESCE(
      CASE
        WHEN s.status = 'graded' THEN 'graded'
        WHEN s.id IS NOT NULL THEN 'submitted'
        ELSE 'pending'
      END,
      'pending'
    )::text,
    s.score,
    s.submitted_at
  FROM public.assignments a
  JOIN public.classes c ON c.id = a.class_id
  JOIN public.class_members cm ON cm.class_id = a.class_id AND cm.student_id = _uid
  LEFT JOIN public.assignment_submissions s
    ON s.assignment_id = a.id AND s.student_id = _uid
  WHERE (_class_id IS NULL OR a.class_id = _class_id)
  ORDER BY a.due_at NULLS LAST, a.created_at DESC;
END; $$;

-- 2. teacher_list_submissions
CREATE OR REPLACE FUNCTION public.teacher_list_submissions(_assignment_id uuid)
RETURNS TABLE(
  submission_id uuid,
  student_id uuid,
  display_name text,
  status text,
  score int,
  submitted_at timestamptz
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid(); _class_id uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT a.class_id INTO _class_id FROM public.assignments a WHERE a.id = _assignment_id;
  IF _class_id IS NULL THEN RAISE EXCEPTION 'Assignment not found'; END IF;
  IF NOT (public.is_class_teacher(_class_id, _uid) OR public.has_role(_uid,'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT
    s.id,
    cm.student_id,
    COALESCE(p.display_name, 'Élève'),
    COALESCE(s.status, 'pending')::text,
    s.score,
    s.submitted_at
  FROM public.class_members cm
  LEFT JOIN public.assignment_submissions s
    ON s.assignment_id = _assignment_id AND s.student_id = cm.student_id
  LEFT JOIN public.profiles p ON p.user_id = cm.student_id
  WHERE cm.class_id = _class_id
  ORDER BY (s.submitted_at IS NULL), s.submitted_at DESC NULLS LAST, p.display_name ASC;
END; $$;

-- 3. teacher_grade_submission
CREATE OR REPLACE FUNCTION public.teacher_grade_submission(
  _submission_id uuid,
  _score int,
  _status text DEFAULT 'graded'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid(); _class_id uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _score IS NULL OR _score < 0 OR _score > 100 THEN
    RAISE EXCEPTION 'Score must be between 0 and 100';
  END IF;
  IF _status NOT IN ('graded','submitted','pending') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;

  SELECT a.class_id INTO _class_id
  FROM public.assignment_submissions s
  JOIN public.assignments a ON a.id = s.assignment_id
  WHERE s.id = _submission_id;

  IF _class_id IS NULL THEN RAISE EXCEPTION 'Submission not found'; END IF;
  IF NOT (public.is_class_teacher(_class_id, _uid) OR public.has_role(_uid,'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  UPDATE public.assignment_submissions
    SET score = _score, status = _status
    WHERE id = _submission_id;

  RETURN _submission_id;
END; $$;
