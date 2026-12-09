CREATE OR REPLACE FUNCTION public.is_task_participant(_task_id uuid, _uid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN auth.role() = 'service_role' OR _uid = auth.uid() OR public.has_role(auth.uid(), 'admin') THEN
    EXISTS (SELECT 1 FROM public.task_participants tp WHERE tp.task_id = _task_id AND tp.user_id = _uid)
  ELSE false END;
$function$;