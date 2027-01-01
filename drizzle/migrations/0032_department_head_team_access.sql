CREATE OR REPLACE FUNCTION public.can_supervise_user(_target uuid, _module public.app_module)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT public.has_module(auth.uid(), _module) AND EXISTS (
    SELECT 1 FROM public.profiles h
    JOIN public.profiles t ON t.department = h.department
    WHERE h.id = auth.uid()
      AND h.approved = true
      AND h.is_department_head = true
      AND t.id = _target
      AND t.id <> h.id
  );
$$;
REVOKE ALL ON FUNCTION public.can_supervise_user(uuid, public.app_module) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_supervise_user(uuid, public.app_module) TO authenticated, service_role;

CREATE POLICY profiles_select_department_head ON public.profiles FOR SELECT TO authenticated
USING ((SELECT public.is_department_head_user((SELECT auth.uid()))) AND public.is_dept_head_of((SELECT auth.uid()), id));

CREATE POLICY purchases_select_department_head ON public.purchases FOR SELECT TO authenticated
USING (public.can_supervise_user(requested_by, 'approvals'));
CREATE POLICY purchases_update_department_head ON public.purchases FOR UPDATE TO authenticated
USING (public.can_supervise_user(requested_by, 'approvals'))
WITH CHECK (public.can_supervise_user(requested_by, 'approvals'));

CREATE POLICY suppliers_select_department_head ON public.suppliers FOR SELECT TO authenticated
USING (public.can_supervise_user(requested_by, 'approvals'));
CREATE POLICY suppliers_update_department_head ON public.suppliers FOR UPDATE TO authenticated
USING (public.can_supervise_user(requested_by, 'approvals'))
WITH CHECK (public.can_supervise_user(requested_by, 'approvals'));

CREATE POLICY attendance_records_select_department_head ON public.attendance_records FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.attendance_employees e WHERE e.id = employee_id AND public.can_supervise_user(e.user_id, 'dochazka')));
CREATE POLICY attendance_records_update_department_head ON public.attendance_records FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.attendance_employees e WHERE e.id = employee_id AND public.can_supervise_user(e.user_id, 'dochazka')))
WITH CHECK (EXISTS (SELECT 1 FROM public.attendance_employees e WHERE e.id = employee_id AND public.can_supervise_user(e.user_id, 'dochazka')));

CREATE POLICY attendance_absences_select_department_head ON public.attendance_absences FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.attendance_employees e WHERE e.id = employee_id AND public.can_supervise_user(e.user_id, 'dochazka')));
CREATE POLICY attendance_absences_update_department_head ON public.attendance_absences FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.attendance_employees e WHERE e.id = employee_id AND public.can_supervise_user(e.user_id, 'dochazka')))
WITH CHECK (EXISTS (SELECT 1 FROM public.attendance_employees e WHERE e.id = employee_id AND public.can_supervise_user(e.user_id, 'dochazka')));

ALTER POLICY deal_stage_history_select ON public.deal_stage_history
USING (deal_id IN (SELECT d.id FROM public.deals d));

ALTER POLICY notifications_select_recipient ON public.attendance_notifications
USING (
  public.has_role((SELECT auth.uid()), 'admin')
  OR (is_for_manager = true AND (
    (SELECT public.can_approve_attendance((SELECT auth.uid())))
    OR EXISTS (SELECT 1 FROM public.attendance_employees e WHERE e.id::text = meta->>'employee_id' AND public.can_supervise_user(e.user_id, 'dochazka'))
  ))
  OR recipient_employee_id IN (SELECT e.id FROM public.attendance_employees e WHERE e.user_id = (SELECT auth.uid()))
);
ALTER POLICY notifications_update_recipient ON public.attendance_notifications
USING (
  public.has_role((SELECT auth.uid()), 'admin')
  OR recipient_employee_id IN (SELECT e.id FROM public.attendance_employees e WHERE e.user_id = (SELECT auth.uid()))
)
WITH CHECK (
  public.has_role((SELECT auth.uid()), 'admin')
  OR recipient_employee_id IN (SELECT e.id FROM public.attendance_employees e WHERE e.user_id = (SELECT auth.uid()))
);

-- Vedoucí smí u cizích řádků změnit jen samotné rozhodnutí.
CREATE OR REPLACE FUNCTION public.guard_purchases_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  decision text[] := ARRAY['status','decided_by','decided_at','decision_note','updated_at'];
BEGIN
  IF public.has_role(auth.uid(), 'admin')
     OR (OLD.requested_by = auth.uid() AND public.is_dept_head_of(auth.uid(), OLD.requested_by)) THEN
    RETURN NEW;
  END IF;
  IF public.can_supervise_user(OLD.requested_by, 'approvals') THEN
    IF (to_jsonb(NEW) - decision) IS DISTINCT FROM (to_jsonb(OLD) - decision)
       OR NEW.decided_by IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'Vedoucí oddělení může žádost pouze schválit nebo zamítnout.' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.decided_by IS DISTINCT FROM OLD.decided_by
     OR NEW.decided_at IS DISTINCT FROM OLD.decided_at
     OR NEW.decision_note IS DISTINCT FROM OLD.decision_note THEN
    RAISE EXCEPTION 'Schvalování nákupů může provést pouze administrátor nebo vedoucí oddělení žadatele.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.guard_suppliers_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  decision text[] := ARRAY['status','decided_by','decided_at','updated_at'];
BEGIN
  IF public.has_role(auth.uid(), 'admin')
     OR (OLD.requested_by = auth.uid() AND public.is_dept_head_of(auth.uid(), OLD.requested_by)) THEN
    RETURN NEW;
  END IF;
  IF public.can_supervise_user(OLD.requested_by, 'approvals') THEN
    IF (to_jsonb(NEW) - decision) IS DISTINCT FROM (to_jsonb(OLD) - decision)
       OR NEW.decided_by IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'Vedoucí oddělení může žádost pouze schválit nebo zamítnout.' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.decided_by IS DISTINCT FROM OLD.decided_by
     OR NEW.decided_at IS DISTINCT FROM OLD.decided_at THEN
    RAISE EXCEPTION 'Schvalování dodavatelů může provést pouze administrátor nebo vedoucí oddělení žadatele.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.guard_attendance_records_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  emp_user uuid;
  decision text[] := ARRAY['approval_status','approved_by','approved_at','approval_note','updated_at'];
BEGIN
  IF public.has_role(auth.uid(), 'admin')
     OR public.can_approve_attendance(auth.uid()) THEN
    RETURN NEW;
  END IF;

  SELECT ae.user_id INTO emp_user
  FROM public.attendance_employees ae
  WHERE ae.id = OLD.employee_id;

  IF emp_user IS NOT NULL AND public.can_supervise_user(emp_user, 'dochazka') THEN
    IF (to_jsonb(NEW) - decision) IS DISTINCT FROM (to_jsonb(OLD) - decision)
       OR (NEW.approved_by IS NOT NULL AND NEW.approved_by IS DISTINCT FROM auth.uid()) THEN
      RAISE EXCEPTION 'Vedoucí oddělení může docházku pouze schválit nebo zamítnout.' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  -- Zaměstnanec smí svůj koncept odeslat ke schválení.
  IF emp_user = auth.uid()
     AND OLD.approval_status = 'draft' AND NEW.approval_status = 'submitted'
     AND NEW.approved_by IS NULL AND NEW.approved_at IS NULL AND NEW.approval_note IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.approval_status IS DISTINCT FROM OLD.approval_status
     OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
     OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
     OR NEW.approval_note IS DISTINCT FROM OLD.approval_note THEN
    RAISE EXCEPTION 'Schvalování záznamů docházky může provést pouze administrátor, schvalovatel docházky nebo vedoucí oddělení.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.guard_attendance_absences_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  emp_user uuid;
  decision text[] := ARRAY['status','resolved_by','resolved_at','updated_at'];
BEGIN
  IF public.has_role(auth.uid(), 'admin')
     OR public.can_approve_attendance(auth.uid()) THEN
    RETURN NEW;
  END IF;

  SELECT ae.user_id INTO emp_user
  FROM public.attendance_employees ae
  WHERE ae.id = OLD.employee_id;

  IF emp_user = auth.uid() AND public.is_dept_head_of(auth.uid(), emp_user) THEN
    RETURN NEW;
  END IF;

  IF emp_user IS NOT NULL AND public.can_supervise_user(emp_user, 'dochazka') THEN
    IF (to_jsonb(NEW) - decision) IS DISTINCT FROM (to_jsonb(OLD) - decision) THEN
      RAISE EXCEPTION 'Vedoucí oddělení může absenci pouze schválit nebo zamítnout.' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.resolved_by IS DISTINCT FROM OLD.resolved_by
     OR NEW.resolved_at IS DISTINCT FROM OLD.resolved_at THEN
    RAISE EXCEPTION 'Schvalování absencí může provést pouze administrátor, schvalovatel docházky nebo vedoucí oddělení.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $function$;