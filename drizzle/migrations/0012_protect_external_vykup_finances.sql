CREATE OR REPLACE FUNCTION public.is_external_vykup_user()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') AND NOT public.has_module(auth.uid(), 'vykupy') AND public.has_module(auth.uid(), 'vykupy_external');
$$;
REVOKE ALL ON FUNCTION public.is_external_vykup_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_external_vykup_user() TO authenticated, service_role;
ALTER POLICY vykupy_select ON public.vykupy USING (NOT public.is_external_vykup_user() AND (public.has_role(auth.uid(), 'admin') OR public.has_module(auth.uid(), 'vykupy') OR created_by = auth.uid() OR assignee_id = auth.uid()));
ALTER POLICY vykupy_update ON public.vykupy USING (NOT public.is_external_vykup_user() AND (public.has_role(auth.uid(), 'admin') OR public.has_module(auth.uid(), 'vykupy') OR created_by = auth.uid() OR assignee_id = auth.uid())) WITH CHECK (NOT public.is_external_vykup_user() AND (public.has_role(auth.uid(), 'admin') OR public.has_module(auth.uid(), 'vykupy') OR created_by = auth.uid() OR assignee_id = auth.uid()));
CREATE OR REPLACE FUNCTION public.read_vykupy_scoped(_id uuid DEFAULT NULL)
RETURNS SETOF jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT CASE WHEN public.is_external_vykup_user() THEN jsonb_build_object(
 'id',v.id,'created_at',v.created_at,'znacka',v.znacka,'model',v.model,'rok_vyroby',v.rok_vyroby,'pocet_km',v.pocet_km,
 'klient',v.klient,'telefon',v.telefon,'zdroj',v.zdroj,'stav',v.stav,'zpracoval',v.zpracoval,'datum_vykupu',v.datum_vykupu,
 'barva',v.barva,'new_in_cz',v.new_in_cz,'service_history',v.service_history,'stav_changed_at',v.stav_changed_at,
 'external_priced_by',v.external_priced_by,'external_priced_amount',v.external_priced_amount,'external_priced_at',v.external_priced_at,
 'owner_expectation_czk',v.owner_expectation_czk,
 'vykoupeno_za',NULL,'prodano_za',NULL,'naklady',0,'naklady_popis',NULL,'provize_vyplacena',NULL,'provize_vyplacena_at',NULL,
 'naceneno_od',NULL,'internal_priced_amount',NULL,'internal_priced_at',NULL,'internal_priced_by_user_id',NULL,'internal_priced_by_name',NULL,
 'poznamka',NULL,'follow_up_at',NULL,'follow_up_notified_at',NULL)
 ELSE to_jsonb(v) END
 FROM public.vykupy v
 WHERE auth.uid() IS NOT NULL AND (_id IS NULL OR v.id = _id)
 AND (public.has_role(auth.uid(), 'admin') OR public.has_module(auth.uid(), 'vykupy') OR v.created_by = auth.uid() OR v.assignee_id = auth.uid())
 ORDER BY v.created_at DESC;
$$;
REVOKE ALL ON FUNCTION public.read_vykupy_scoped(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.read_vykupy_scoped(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.save_external_vykup_pricing(_id uuid, _by text, _amount numeric, _at timestamptz)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE saved_id uuid;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_external_vykup_user() THEN RAISE EXCEPTION 'Nemáte oprávnění k externímu nacenění.' USING ERRCODE='42501'; END IF;
 UPDATE public.vykupy SET external_priced_by = _by, external_priced_amount = _amount, external_priced_at = _at
 WHERE id = _id AND (created_by = auth.uid() OR assignee_id = auth.uid()) RETURNING id INTO saved_id;
 IF saved_id IS NULL THEN RAISE EXCEPTION 'Výkup není přidělen vašemu účtu.' USING ERRCODE='42501'; END IF;
 RETURN saved_id;
END;
$$;
REVOKE ALL ON FUNCTION public.save_external_vykup_pricing(uuid,text,numeric,timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_external_vykup_pricing(uuid,text,numeric,timestamptz) TO authenticated;