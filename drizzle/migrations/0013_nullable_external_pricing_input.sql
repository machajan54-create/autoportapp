CREATE OR REPLACE FUNCTION public.save_external_vykup_pricing_input(_id uuid, _values jsonb)
RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path = public AS $$
 SELECT public.save_external_vykup_pricing(_id, _values->>'external_priced_by', NULLIF(_values->>'external_priced_amount','')::numeric, NULLIF(_values->>'external_priced_at','')::timestamptz);
$$;
REVOKE ALL ON FUNCTION public.save_external_vykup_pricing_input(uuid,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_external_vykup_pricing_input(uuid,jsonb) TO authenticated;