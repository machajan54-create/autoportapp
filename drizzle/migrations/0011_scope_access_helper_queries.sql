CREATE OR REPLACE FUNCTION public.has_module(_user_id uuid, _module public.app_module)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
 SELECT CASE WHEN auth.role() = 'service_role' OR _user_id = auth.uid() OR public.has_role(auth.uid(), 'admin') THEN
   public.has_role(_user_id, 'admin') OR EXISTS (SELECT 1 FROM public.user_modules WHERE user_id = _user_id AND module = _module)
 ELSE false END;
$$;
CREATE OR REPLACE FUNCTION public.is_approved_user(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
 SELECT CASE WHEN auth.role() = 'service_role' OR _uid = auth.uid() OR public.has_role(auth.uid(), 'admin') THEN
   EXISTS (SELECT 1 FROM public.profiles WHERE id = _uid AND approved = true)
 ELSE false END;
$$;
CREATE OR REPLACE FUNCTION public.can_approve_attendance(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
 SELECT CASE WHEN auth.role() = 'service_role' OR _uid = auth.uid() OR public.has_role(auth.uid(), 'admin') THEN
   public.has_role(_uid, 'admin') OR EXISTS (SELECT 1 FROM public.attendance_employees ae WHERE ae.user_id = _uid AND COALESCE(ae.can_approve_absences, false) = true)
 ELSE false END;
$$;
CREATE OR REPLACE FUNCTION public.is_dept_head_of(_head uuid, _requester uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
 SELECT CASE WHEN auth.role() = 'service_role' OR _head = auth.uid() OR public.has_role(auth.uid(), 'admin') THEN
   EXISTS (SELECT 1 FROM public.profiles h JOIN public.profiles r ON r.department = h.department WHERE h.id = _head AND h.is_department_head = true AND r.id = _requester AND h.department IS NOT NULL)
 ELSE false END;
$$;