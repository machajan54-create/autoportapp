CREATE TABLE public.profit_extras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year int NOT NULL,
  month int NOT NULL CHECK (month BETWEEN 1 AND 12),
  kind text NOT NULL CHECK (kind IN ('bonus_mesicni','bonus_mimoradny','prispevek_asistent')),
  amount numeric NOT NULL,
  poznamka text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profit_extras TO authenticated;
GRANT ALL ON public.profit_extras TO service_role;
ALTER TABLE public.profit_extras ENABLE ROW LEVEL SECURITY;
CREATE POLICY profit_extras_select ON public.profit_extras FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')) OR (SELECT public.has_module((SELECT auth.uid()), 'zisky')));
CREATE POLICY profit_extras_insert ON public.profit_extras FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')) OR (SELECT public.has_module((SELECT auth.uid()), 'zisky')));
CREATE POLICY profit_extras_update ON public.profit_extras FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')) OR (SELECT public.has_module((SELECT auth.uid()), 'zisky')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')) OR (SELECT public.has_module((SELECT auth.uid()), 'zisky')));
CREATE POLICY profit_extras_delete ON public.profit_extras FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE INDEX profit_extras_year_idx ON public.profit_extras (year, month);
COMMENT ON COLUMN public.profit_sales.bonus_mesicni IS 'DEPRECATED: replaced by profit_extras';
COMMENT ON COLUMN public.profit_sales.bonus_mimoradny IS 'DEPRECATED: replaced by profit_extras';
COMMENT ON COLUMN public.profit_sales.prispevek_asistent IS 'DEPRECATED: replaced by profit_extras';