CREATE TABLE public.work_report_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 work_date date NOT NULL,
 activity text NOT NULL CHECK (length(btrim(activity)) BETWEEN 1 AND 300),
 minutes integer NOT NULL CHECK (minutes BETWEEN 1 AND 1440),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.work_report_entries TO authenticated;
GRANT ALL ON public.work_report_entries TO service_role;
ALTER TABLE public.work_report_entries ENABLE ROW LEVEL SECURITY;
CREATE INDEX work_report_entries_user_date_idx ON public.work_report_entries(user_id, work_date);
CREATE INDEX work_report_entries_date_idx ON public.work_report_entries(work_date);
CREATE FUNCTION public.can_use_work_reports() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND approved = true)
 AND public.has_module(auth.uid(), 'work_reports'::public.app_module);
$$;
REVOKE EXECUTE ON FUNCTION public.can_use_work_reports() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_use_work_reports() TO authenticated, service_role;
CREATE POLICY "Read own reports or all as admin" ON public.work_report_entries FOR SELECT TO authenticated
 USING ((SELECT public.can_use_work_reports()) AND (user_id = (SELECT auth.uid()) OR (SELECT public.has_role(auth.uid(), 'admin'))));
CREATE POLICY "Create own reports" ON public.work_report_entries FOR INSERT TO authenticated
 WITH CHECK ((SELECT public.can_use_work_reports()) AND user_id = (SELECT auth.uid()));
CREATE POLICY "Update own reports" ON public.work_report_entries FOR UPDATE TO authenticated
 USING ((SELECT public.can_use_work_reports()) AND user_id = (SELECT auth.uid()))
 WITH CHECK ((SELECT public.can_use_work_reports()) AND user_id = (SELECT auth.uid()));
CREATE POLICY "Delete own reports" ON public.work_report_entries FOR DELETE TO authenticated
 USING ((SELECT public.can_use_work_reports()) AND user_id = (SELECT auth.uid()));