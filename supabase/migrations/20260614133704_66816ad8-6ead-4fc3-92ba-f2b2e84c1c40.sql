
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
DECLARE
  _uid uuid := auth.uid();
  _class_id uuid;
  _assignment_id uuid;
  _student_id uuid;
  _subject text;
  _title text;
  _topic text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _score IS NULL OR _score < 0 OR _score > 100 THEN
    RAISE EXCEPTION 'Score must be between 0 and 100';
  END IF;
  IF _status NOT IN ('graded','submitted','pending') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;

  SELECT a.class_id, a.id, s.student_id, a.subject, a.title
    INTO _class_id, _assignment_id, _student_id, _subject, _title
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

  -- Feed analytics for the student (not the teacher) when grading is finalised.
  IF _status = 'graded' AND _subject IS NOT NULL AND length(trim(_subject)) > 0 THEN
    _topic := COALESCE(NULLIF(trim(_title), ''), '_general_');

    INSERT INTO public.learning_sessions(user_id, kind, subject, topic, score, duration_seconds, payload)
    VALUES (
      _student_id, 'assignment', _subject, NULLIF(_title,''), _score, 0,
      jsonb_build_object('assignment_id', _assignment_id, 'source', 'graded_assignment')
    );

    INSERT INTO public.student_mastery(user_id, subject, topic, mastery_score, attempts, last_score, last_updated)
    VALUES (_student_id, _subject, _topic, _score, 1, _score, now())
    ON CONFLICT (user_id, subject, topic) DO UPDATE SET
      mastery_score = ROUND((public.student_mastery.mastery_score * 0.7 + EXCLUDED.last_score * 0.3)::numeric, 2),
      attempts = public.student_mastery.attempts + 1,
      last_score = EXCLUDED.last_score,
      last_updated = now();
  END IF;

  RETURN _submission_id;
END; $$;
