CREATE OR REPLACE FUNCTION public.is_department_head_user(_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
 SELECT CASE WHEN auth.role() = 'service_role' OR _uid = auth.uid() OR public.has_role(auth.uid(), 'admin') THEN
   EXISTS (SELECT 1 FROM public.profiles WHERE id = _uid AND approved = true AND is_department_head = true AND department IS NOT NULL)
 ELSE false END;
$$;
REVOKE EXECUTE ON FUNCTION public.is_department_head_user(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_department_head_user(uuid) TO authenticated, service_role;
DROP POLICY IF EXISTS "Read own reports or all as admin" ON public.work_report_entries;
CREATE POLICY "Read own reports, all as admin or department head" ON public.work_report_entries FOR SELECT TO authenticated
 USING ((SELECT public.can_use_work_reports()) AND (user_id = (SELECT auth.uid()) OR (SELECT public.has_role(auth.uid(), 'admin')) OR (SELECT public.is_department_head_user(auth.uid()))));