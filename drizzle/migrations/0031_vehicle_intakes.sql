CREATE FUNCTION public.can_use_vehicle_intake() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND approved = true)
 AND (public.has_role(auth.uid(), 'admin') OR public.has_module(auth.uid(), 'vehicle_intake'::public.app_module));
$$;
REVOKE EXECUTE ON FUNCTION public.can_use_vehicle_intake() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_use_vehicle_intake() TO authenticated, service_role;

CREATE TABLE public.vehicle_intakes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 vin text NOT NULL UNIQUE CHECK (vin ~ '^[A-HJ-NPR-Z0-9]{17}$'),
 model text CHECK (model IS NULL OR length(model) <= 80),
 drive_folder_id text NOT NULL,
 status text NOT NULL DEFAULT 'rozpracovano' CHECK (status IN ('rozpracovano','hotovo')),
 photo_count integer NOT NULL DEFAULT 0 CHECK (photo_count >= 0),
 created_by uuid NOT NULL REFERENCES public.profiles(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX vehicle_intakes_created_by_idx ON public.vehicle_intakes(created_by);
CREATE INDEX vehicle_intakes_created_at_idx ON public.vehicle_intakes(created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vehicle_intakes TO authenticated;
GRANT ALL ON public.vehicle_intakes TO service_role;
ALTER TABLE public.vehicle_intakes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Vehicle intake module reads intakes" ON public.vehicle_intakes FOR SELECT TO authenticated
 USING ((SELECT public.can_use_vehicle_intake()));
CREATE POLICY "Vehicle intake module creates intakes" ON public.vehicle_intakes FOR INSERT TO authenticated
 WITH CHECK ((SELECT public.can_use_vehicle_intake()) AND created_by = (SELECT auth.uid()));
CREATE POLICY "Vehicle intake module updates intakes" ON public.vehicle_intakes FOR UPDATE TO authenticated
 USING ((SELECT public.can_use_vehicle_intake())) WITH CHECK ((SELECT public.can_use_vehicle_intake()));
CREATE POLICY "Admin deletes vehicle intakes" ON public.vehicle_intakes FOR DELETE TO authenticated
 USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE TABLE public.vehicle_intake_settings (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 root_folder_id text,
 root_folder_name text,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.vehicle_intake_settings TO authenticated;
GRANT ALL ON public.vehicle_intake_settings TO service_role;
ALTER TABLE public.vehicle_intake_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Vehicle intake module reads settings" ON public.vehicle_intake_settings FOR SELECT TO authenticated
 USING ((SELECT public.can_use_vehicle_intake()));
CREATE POLICY "Admin creates vehicle intake settings" ON public.vehicle_intake_settings FOR INSERT TO authenticated
 WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admin updates vehicle intake settings" ON public.vehicle_intake_settings FOR UPDATE TO authenticated
 USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
INSERT INTO public.vehicle_intake_settings (singleton) VALUES (true);