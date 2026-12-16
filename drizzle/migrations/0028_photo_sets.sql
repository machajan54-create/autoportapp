CREATE FUNCTION public.can_use_photos() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND approved = true)
 AND (public.has_role(auth.uid(), 'admin') OR public.has_module(auth.uid(), 'photos'::public.app_module));
$$;
REVOKE EXECUTE ON FUNCTION public.can_use_photos() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_use_photos() TO authenticated, service_role;

CREATE TABLE public.photo_sets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 vin text NOT NULL UNIQUE CHECK (vin ~ '^[A-HJ-NPR-Z0-9]{17}$'),
 model text CHECK (model IS NULL OR length(model) <= 80),
 drive_folder_id text NOT NULL,
 status text NOT NULL DEFAULT 'rozfoceno' CHECK (status IN ('rozfoceno','hotovo')),
 photo_count integer NOT NULL DEFAULT 0 CHECK (photo_count >= 0),
 created_by uuid NOT NULL REFERENCES public.profiles(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX photo_sets_created_by_idx ON public.photo_sets(created_by);
CREATE INDEX photo_sets_created_at_idx ON public.photo_sets(created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.photo_sets TO authenticated;
GRANT ALL ON public.photo_sets TO service_role;
ALTER TABLE public.photo_sets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Photos module reads sets" ON public.photo_sets FOR SELECT TO authenticated
 USING ((SELECT public.can_use_photos()));
CREATE POLICY "Photos module creates sets" ON public.photo_sets FOR INSERT TO authenticated
 WITH CHECK ((SELECT public.can_use_photos()) AND created_by = (SELECT auth.uid()));
CREATE POLICY "Photos module updates sets" ON public.photo_sets FOR UPDATE TO authenticated
 USING ((SELECT public.can_use_photos())) WITH CHECK ((SELECT public.can_use_photos()));
CREATE POLICY "Admin deletes sets" ON public.photo_sets FOR DELETE TO authenticated
 USING ((SELECT public.has_role(auth.uid(), 'admin')));

CREATE TABLE public.photo_settings (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 root_folder_id text,
 root_folder_name text,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.photo_settings TO authenticated;
GRANT ALL ON public.photo_settings TO service_role;
ALTER TABLE public.photo_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Photos module reads settings" ON public.photo_settings FOR SELECT TO authenticated
 USING ((SELECT public.can_use_photos()));
CREATE POLICY "Admin creates settings" ON public.photo_settings FOR INSERT TO authenticated
 WITH CHECK ((SELECT public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Admin updates settings" ON public.photo_settings FOR UPDATE TO authenticated
 USING ((SELECT public.has_role(auth.uid(), 'admin'))) WITH CHECK ((SELECT public.has_role(auth.uid(), 'admin')));
INSERT INTO public.photo_settings (singleton) VALUES (true);