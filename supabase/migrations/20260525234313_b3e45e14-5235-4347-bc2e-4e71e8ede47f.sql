-- ============ learning_sessions ============
CREATE TABLE public.learning_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL, -- 'battle' | 'quiz' | 'flashcards' | 'summary' | 'mindmap' | 'podcast' | 'chat' | 'reading'
  subject text,
  topic text,
  score int, -- 0-100, NULL if not scorable
  duration_seconds int DEFAULT 0,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_learning_sessions_user_date ON public.learning_sessions(user_id, occurred_at DESC);
CREATE INDEX idx_learning_sessions_user_subject ON public.learning_sessions(user_id, subject);

ALTER TABLE public.learning_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own sessions" ON public.learning_sessions
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users insert own sessions" ON public.learning_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "No direct updates on learning_sessions" ON public.learning_sessions
  FOR UPDATE TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY "No direct deletes on learning_sessions" ON public.learning_sessions
  FOR DELETE TO authenticated USING (false);

-- ============ student_mastery ============
CREATE TABLE public.student_mastery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  subject text NOT NULL,
  topic text NOT NULL DEFAULT '_general_',
  mastery_score numeric(5,2) NOT NULL DEFAULT 0, -- 0-100
  attempts int NOT NULL DEFAULT 0,
  last_score int,
  last_updated timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, subject, topic)
);

CREATE INDEX idx_student_mastery_user ON public.student_mastery(user_id);

ALTER TABLE public.student_mastery ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own mastery" ON public.student_mastery
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "No direct inserts on student_mastery" ON public.student_mastery
  FOR INSERT TO authenticated WITH CHECK (false);
CREATE POLICY "No direct updates on student_mastery" ON public.student_mastery
  FOR UPDATE TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY "No direct deletes on student_mastery" ON public.student_mastery
  FOR DELETE TO authenticated USING (false);

-- Allow teachers and admins to view their students' mastery (school-scoped for teachers via app layer later)
CREATE POLICY "Teachers/admins view all mastery" ON public.student_mastery
  FOR SELECT USING (public.has_role(auth.uid(), 'teacher') OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Teachers/admins view all sessions" ON public.learning_sessions
  FOR SELECT USING (public.has_role(auth.uid(), 'teacher') OR public.has_role(auth.uid(), 'admin'));

-- ============ record_learning_session ============
CREATE OR REPLACE FUNCTION public.record_learning_session(
  _kind text,
  _subject text DEFAULT NULL,
  _topic text DEFAULT NULL,
  _score int DEFAULT NULL,
  _duration_seconds int DEFAULT 0,
  _payload jsonb DEFAULT '{}'::jsonb
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _session_id uuid;
  _topic_norm text;
  _new_mastery numeric;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _kind IS NULL OR length(_kind) = 0 OR length(_kind) > 30 THEN
    RAISE EXCEPTION 'Invalid kind';
  END IF;
  IF _score IS NOT NULL AND (_score < 0 OR _score > 100) THEN
    RAISE EXCEPTION 'Invalid score';
  END IF;
  IF _duration_seconds < 0 OR _duration_seconds > 7200 THEN
    _duration_seconds := 0;
  END IF;

  INSERT INTO public.learning_sessions(user_id, kind, subject, topic, score, duration_seconds, payload)
  VALUES (_uid, _kind, NULLIF(_subject,''), NULLIF(_topic,''), _score, _duration_seconds, COALESCE(_payload, '{}'::jsonb))
  RETURNING id INTO _session_id;

  -- Update mastery if we have subject + score
  IF _subject IS NOT NULL AND _subject <> '' AND _score IS NOT NULL THEN
    _topic_norm := COALESCE(NULLIF(_topic, ''), '_general_');

    INSERT INTO public.student_mastery(user_id, subject, topic, mastery_score, attempts, last_score, last_updated)
    VALUES (_uid, _subject, _topic_norm, _score, 1, _score, now())
    ON CONFLICT (user_id, subject, topic) DO UPDATE
      SET
        -- weighted: 70% previous, 30% new (favor recent)
        mastery_score = ROUND((public.student_mastery.mastery_score * 0.7 + EXCLUDED.last_score * 0.3)::numeric, 2),
        attempts = public.student_mastery.attempts + 1,
        last_score = EXCLUDED.last_score,
        last_updated = now();
  END IF;

  RETURN _session_id;
END;
$$;

-- ============ get_student_mastery_radar ============
CREATE OR REPLACE FUNCTION public.get_student_mastery_radar(_user_id uuid DEFAULT auth.uid())
RETURNS TABLE(subject text, mastery int, attempts int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF _user_id IS DISTINCT FROM auth.uid()
     AND NOT public.has_role(auth.uid(), 'admin')
     AND NOT public.has_role(auth.uid(), 'teacher') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT
    sm.subject,
    ROUND(AVG(sm.mastery_score))::int,
    SUM(sm.attempts)::int
  FROM public.student_mastery sm
  WHERE sm.user_id = _user_id
  GROUP BY sm.subject
  ORDER BY AVG(sm.mastery_score) DESC
  LIMIT 8;
END; $$;

-- ============ get_student_learning_trends ============
CREATE OR REPLACE FUNCTION public.get_student_learning_trends(_user_id uuid DEFAULT auth.uid(), _days int DEFAULT 30)
RETURNS TABLE(day date, avg_score int, sessions int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF _user_id IS DISTINCT FROM auth.uid() AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF _days < 7 OR _days > 90 THEN _days := 30; END IF;

  RETURN QUERY
  SELECT
    d::date,
    COALESCE(ROUND(AVG(ls.score))::int, 0),
    COUNT(ls.id)::int
  FROM generate_series(current_date - (_days - 1), current_date, '1 day'::interval) d
  LEFT JOIN public.learning_sessions ls
    ON ls.user_id = _user_id
    AND ls.occurred_at::date = d::date
    AND ls.score IS NOT NULL
  GROUP BY d
  ORDER BY d;
END; $$;

-- ============ get_student_recommendations ============
CREATE OR REPLACE FUNCTION public.get_student_recommendations(_user_id uuid DEFAULT auth.uid(), _limit int DEFAULT 5)
RETURNS TABLE(kind text, subject text, topic text, reason text, priority int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF _user_id IS DISTINCT FROM auth.uid() AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  -- 1) Weak masteries (< 50)
  SELECT 'reinforce'::text, sm.subject, sm.topic,
    'mastery_low'::text, 100 - sm.mastery_score::int
  FROM public.student_mastery sm
  WHERE sm.user_id = _user_id AND sm.mastery_score < 50
  ORDER BY sm.mastery_score ASC
  LIMIT _limit;

  IF NOT FOUND THEN
    RETURN QUERY
    -- 2) Subjects never practised but in user's documents
    SELECT 'discover'::text, (d.metadata->>'subject')::text, NULL::text,
      'never_practised'::text, 50
    FROM public.documents d
    WHERE d.user_id = _user_id
      AND d.metadata->>'subject' IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM public.student_mastery sm
        WHERE sm.user_id = _user_id AND sm.subject = (d.metadata->>'subject')::text
      )
    LIMIT _limit;
  END IF;
END; $$;