
-- 1) Helper
CREATE OR REPLACE FUNCTION public.is_pricing_manager(_uid uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.has_role(_uid, 'admin'::app_role) OR public.has_role(_uid, 'business_admin'::app_role);
$$;

-- 2) pricing_config
CREATE TABLE public.pricing_config (
  key text PRIMARY KEY,
  value numeric NOT NULL,
  label text,
  category text,
  unit text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
GRANT SELECT ON public.pricing_config TO authenticated;
GRANT ALL ON public.pricing_config TO service_role;
ALTER TABLE public.pricing_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pricing_config readable by authenticated"
  ON public.pricing_config FOR SELECT TO authenticated USING (true);

-- Seed
INSERT INTO public.pricing_config(key, value, label, category, unit) VALUES
  ('lab.A.N1', 0,   'Labo Mode A · N1 (consultation)', 'lab_generation', 'credits'),
  ('lab.A.N2', 15,  'Labo Mode A · N2 (adaptation)',   'lab_generation', 'credits'),
  ('lab.A.N3', 80,  'Labo Mode A · N3 (génération)',   'lab_generation', 'credits'),
  ('lab.B.N1', 0,   'Labo Mode B · N1',                'lab_generation', 'credits'),
  ('lab.B.N2', 25,  'Labo Mode B · N2',                'lab_generation', 'credits'),
  ('lab.B.N3', 280, 'Labo Mode B · N3',                'lab_generation', 'credits'),
  ('lab.C.N1', 0,   'Labo Mode C · N1',                'lab_generation', 'credits'),
  ('lab.C.N2', 80,  'Labo Mode C · N2',                'lab_generation', 'credits'),
  ('lab.C.N3', 620, 'Labo Mode C · N3',                'lab_generation', 'credits'),
  ('credit.unit_fcfa', 1,    'Valeur d''un crédit en FCFA',       'credits', 'fcfa'),
  ('pack.small_fcfa',  800,  'Pack crédits · petit',              'credits', 'fcfa'),
  ('pack.medium_fcfa', 2000, 'Pack crédits · moyen',              'credits', 'fcfa'),
  ('pack.large_fcfa',  5500, 'Pack crédits · grand',              'credits', 'fcfa'),
  ('royalty.consultation_fcfa',     10, 'Royalty par consultation (standard)', 'royalty', 'fcfa'),
  ('royalty.consultation_top_fcfa', 15, 'Royalty par consultation (top, note ≥ 4)', 'royalty', 'fcfa'),
  ('commission.marketplace_pct', 30, 'Commission marketplace (%)', 'commission', 'pct'),
  ('commission.coaching_pct',    20, 'Commission coaching (%)',    'commission', 'pct'),
  ('llm.cost_per_student_phase1_fcfa', 600, 'Coût LLM par élève actif · Phase 1', 'cost', 'fcfa'),
  ('llm.cost_per_student_phase2_fcfa', 250, 'Coût LLM par élève actif · Phase 2', 'cost', 'fcfa'),
  ('llm.cost_per_student_phase3_fcfa', 80,  'Coût LLM par élève actif · Phase 3', 'cost', 'fcfa');

-- 3) offers
CREATE TABLE public.offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  segment text NOT NULL CHECK (segment IN ('school','parent','student','institution')),
  description text,
  params jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.offers TO authenticated;
GRANT ALL ON public.offers TO service_role;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "offers manageable by pricing managers"
  ON public.offers FOR ALL TO authenticated
  USING (public.is_pricing_manager(auth.uid()))
  WITH CHECK (public.is_pricing_manager(auth.uid()));

CREATE TRIGGER trg_offers_updated_at BEFORE UPDATE ON public.offers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4) RPCs
CREATE OR REPLACE FUNCTION public.pricing_list()
RETURNS SETOF public.pricing_config
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT * FROM public.pricing_config ORDER BY category NULLS LAST, key;
$$;

CREATE OR REPLACE FUNCTION public.pricing_set(_key text, _value numeric)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF NOT public.is_pricing_manager(_uid) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  UPDATE public.pricing_config
    SET value = _value, updated_at = now(), updated_by = _uid
    WHERE key = _key;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown pricing key: %', _key; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.offer_list()
RETURNS SETOF public.offers
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.is_pricing_manager(auth.uid()) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  RETURN QUERY SELECT * FROM public.offers ORDER BY created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.offer_upsert(
  _id uuid DEFAULT NULL,
  _name text DEFAULT NULL,
  _segment text DEFAULT NULL,
  _description text DEFAULT NULL,
  _params jsonb DEFAULT '{}'::jsonb,
  _is_active boolean DEFAULT true
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid(); _new_id uuid;
BEGIN
  IF NOT public.is_pricing_manager(_uid) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF _name IS NULL OR length(trim(_name)) = 0 THEN RAISE EXCEPTION 'Name required'; END IF;
  IF _segment IS NULL OR _segment NOT IN ('school','parent','student','institution') THEN
    RAISE EXCEPTION 'Invalid segment';
  END IF;

  IF _id IS NULL THEN
    INSERT INTO public.offers(name, segment, description, params, is_active, created_by)
    VALUES (trim(_name), _segment, _description, COALESCE(_params,'{}'::jsonb), _is_active, _uid)
    RETURNING id INTO _new_id;
    RETURN _new_id;
  ELSE
    UPDATE public.offers SET
      name = trim(_name),
      segment = _segment,
      description = _description,
      params = COALESCE(_params,'{}'::jsonb),
      is_active = _is_active,
      updated_at = now()
    WHERE id = _id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Offer not found'; END IF;
    RETURN _id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.offer_delete(_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.is_pricing_manager(auth.uid()) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  DELETE FROM public.offers WHERE id = _id;
END;
$$;

CREATE OR REPLACE FUNCTION public.offer_simulate(_offer_id uuid, _scenario jsonb)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _offer public.offers;
  _scen jsonb := COALESCE(_scenario, '{}'::jsonb);
  _params jsonb;
  _phase int;
  _llm_cost_per numeric;
  _seats int;
  _adoption numeric;
  _paying numeric;
  _active_users int;
  _paying_users int;
  _children int;
  _price_seat numeric;
  _price_child numeric;
  _included_credits numeric;
  _gross numeric := 0;
  _commission_pct numeric := 0;
  _commission numeric := 0;
  _llm_cost numeric := 0;
  _net numeric := 0;
  _period text;
  _months_factor numeric := 1;
  _sibling jsonb;
  _disc numeric;
  _child_price numeric;
  _i int;
  _annual_gross numeric;
  _annual_llm numeric;
  _annual_commission numeric;
  _annual_net numeric;
BEGIN
  IF NOT public.is_pricing_manager(_uid) THEN RAISE EXCEPTION 'Not authorized'; END IF;

  SELECT * INTO _offer FROM public.offers WHERE id = _offer_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Offer not found'; END IF;
  _params := COALESCE(_offer.params, '{}'::jsonb);

  -- LLM phase cost lookup
  _phase := COALESCE((_scen->>'llm_phase')::int, 1);
  IF _phase NOT IN (1,2,3) THEN _phase := 1; END IF;
  SELECT value INTO _llm_cost_per FROM public.pricing_config
    WHERE key = 'llm.cost_per_student_phase' || _phase::text || '_fcfa';
  _llm_cost_per := COALESCE(_llm_cost_per, 0);

  _period := COALESCE(_scen->>'period', _params->>'billing', 'monthly');

  IF _offer.segment IN ('school','institution') THEN
    _seats    := COALESCE((_scen->>'seats')::int, (_params->>'min_seats')::int, 0);
    _adoption := COALESCE((_scen->>'adoption_rate_pct')::numeric, 80) / 100.0;
    _paying   := COALESCE((_scen->>'paying_rate_pct')::numeric, 100) / 100.0;
    _active_users := GREATEST(0, floor(_seats * _adoption))::int;
    _paying_users := GREATEST(0, floor(_seats * _paying))::int;
    _price_seat   := COALESCE((_params->>'price_per_seat_fcfa')::numeric, 0);
    _included_credits := COALESCE((_params->>'included_credits')::numeric, 0);
    _gross := _price_seat * _paying_users;
    _llm_cost := _llm_cost_per * _active_users;

  ELSIF _offer.segment = 'parent' THEN
    _children := COALESCE((_scen->>'children')::int, 1);
    _price_child := COALESCE((_params->>'price_per_child_fcfa')::numeric, 0);
    _sibling := COALESCE(_params->'sibling_discount_pct', '[]'::jsonb);
    _gross := 0;
    FOR _i IN 1.._children LOOP
      IF jsonb_typeof(_sibling) = 'array' AND jsonb_array_length(_sibling) >= _i THEN
        _disc := COALESCE((_sibling->(_i-1))::text::numeric, 0);
      ELSE
        _disc := 0;
      END IF;
      _child_price := _price_child * (1 - _disc/100.0);
      _gross := _gross + _child_price;
    END LOOP;
    _active_users := _children;
    _paying_users := _children;
    _llm_cost := _llm_cost_per * _active_users;

  ELSE -- student
    _active_users := COALESCE((_scen->>'students')::int, 1);
    _paying_users := _active_users;
    _gross := COALESCE((_params->>'price_per_student_fcfa')::numeric, 0) * _paying_users;
    _llm_cost := _llm_cost_per * _active_users;
  END IF;

  -- Commission (if specified on the offer)
  IF (_params ? 'commission_key') THEN
    SELECT value INTO _commission_pct FROM public.pricing_config WHERE key = _params->>'commission_key';
    _commission_pct := COALESCE(_commission_pct, 0);
    _commission := _gross * _commission_pct / 100.0;
  END IF;

  _net := _gross - _llm_cost - _commission;

  -- Annualize
  IF _period = 'annual' THEN
    _months_factor := 1;
    _annual_gross := _gross;
    _annual_llm := _llm_cost * 12; -- LLM cost is per-month exposure for users when offer is annual
    _annual_commission := _commission;
    _annual_net := _annual_gross - _annual_llm - _annual_commission;
  ELSE
    _months_factor := 12;
    _annual_gross := _gross * 12;
    _annual_llm := _llm_cost * 12;
    _annual_commission := _commission * 12;
    _annual_net := _annual_gross - _annual_llm - _annual_commission;
  END IF;

  RETURN jsonb_build_object(
    'inputs', jsonb_build_object(
      'offer_id', _offer.id,
      'offer_name', _offer.name,
      'segment', _offer.segment,
      'params', _params,
      'scenario', _scen,
      'llm_phase', _phase,
      'llm_cost_per_student_fcfa', _llm_cost_per,
      'commission_pct', _commission_pct
    ),
    'active_users', _active_users,
    'paying_users', _paying_users,
    'gross_revenue_fcfa', _gross,
    'llm_cost_fcfa', _llm_cost,
    'commission_fcfa', _commission,
    'net_margin_fcfa', _net,
    'period', _period,
    'annualized', jsonb_build_object(
      'gross_revenue_fcfa', _annual_gross,
      'llm_cost_fcfa', _annual_llm,
      'commission_fcfa', _annual_commission,
      'net_margin_fcfa', _annual_net
    )
  );
END;
$$;
