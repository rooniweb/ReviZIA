CREATE OR REPLACE FUNCTION public._compose_class_name(_level text, _serie text, _groupe text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $function$
  SELECT trim(regexp_replace(
    COALESCE(_level,'') || ' ' || COALESCE(NULLIF(_serie,''),'') || ' ' || COALESCE(NULLIF(_groupe,''),''),
    '\s+', ' ', 'g'
  ));
$function$;