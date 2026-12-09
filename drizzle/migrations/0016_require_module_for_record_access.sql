DROP POLICY IF EXISTS claims_select ON public.claims;
DROP POLICY IF EXISTS claims_update ON public.claims;
CREATE POLICY claims_select ON public.claims FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR (public.has_module(auth.uid(),'claims') AND (created_by = auth.uid() OR assignee_id = auth.uid())));
CREATE POLICY claims_update ON public.claims FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR (public.has_module(auth.uid(),'claims') AND (created_by = auth.uid() OR assignee_id = auth.uid())))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR (public.has_module(auth.uid(),'claims') AND (created_by = auth.uid() OR assignee_id = auth.uid())));

DROP POLICY IF EXISTS demo_orders_select ON public.demo_orders;
DROP POLICY IF EXISTS demo_orders_update ON public.demo_orders;
CREATE POLICY demo_orders_select ON public.demo_orders FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR (public.has_module(auth.uid(),'demo_orders') AND (created_by = auth.uid() OR assignee_id = auth.uid())));
CREATE POLICY demo_orders_update ON public.demo_orders FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR (public.has_module(auth.uid(),'demo_orders') AND (created_by = auth.uid() OR assignee_id = auth.uid())))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR (public.has_module(auth.uid(),'demo_orders') AND (created_by = auth.uid() OR assignee_id = auth.uid())));

DROP POLICY IF EXISTS evidence_orders_select ON public.evidence_orders;
DROP POLICY IF EXISTS evidence_orders_update ON public.evidence_orders;
CREATE POLICY evidence_orders_select ON public.evidence_orders FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR (public.has_module(auth.uid(),'evidence_zakazek') AND (created_by = auth.uid() OR assignee_id = auth.uid())));
CREATE POLICY evidence_orders_update ON public.evidence_orders FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR (public.has_module(auth.uid(),'evidence_zakazek') AND (created_by = auth.uid() OR assignee_id = auth.uid())))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR (public.has_module(auth.uid(),'evidence_zakazek') AND (created_by = auth.uid() OR assignee_id = auth.uid())));