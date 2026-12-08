CREATE OR REPLACE FUNCTION public.can_supervise_deal(_owner_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'admin'::public.app_role) OR EXISTS (
    SELECT 1 FROM public.profiles head
    WHERE head.id = auth.uid()
      AND head.approved = true
      AND head.is_department_head = true
      AND head.department IS NOT NULL
      AND public.has_module(auth.uid(), 'deals'::public.app_module)
      AND (head.department = 'vedeni'::public.app_department OR EXISTS (
        SELECT 1 FROM public.profiles owner
        WHERE owner.id = _owner_id AND owner.department = head.department
      ))
  );
$$;
REVOKE ALL ON FUNCTION public.can_supervise_deal(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_supervise_deal(uuid) TO authenticated, service_role;
CREATE POLICY deals_select_supervisor ON public.deals FOR SELECT TO authenticated
USING (public.can_supervise_deal(owner_id));