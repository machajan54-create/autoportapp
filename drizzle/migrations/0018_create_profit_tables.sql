CREATE TABLE public.profit_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year integer NOT NULL,
  month integer NOT NULL CHECK (month BETWEEN 1 AND 12),
  poradi integer,
  counts boolean NOT NULL DEFAULT true,
  prihlaseno boolean,
  reg_month integer,
  model text,
  vis text,
  prodejce text,
  zakaznik text,
  faktura numeric,
  participace numeric,
  prodej numeric,
  naklady numeric,
  dobropisy numeric,
  nenarokove numeric,
  kanal text,
  sleva numeric,
  leasing numeric,
  gap numeric,
  provize numeric,
  bonus numeric,
  doplnkove numeric,
  poznamka text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX profit_sales_period_idx ON public.profit_sales (year, month);
CREATE TABLE public.profit_targets (
  year integer NOT NULL,
  month integer NOT NULL CHECK (month BETWEEN 1 AND 12),
  target integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (year, month)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profit_sales TO authenticated;
GRANT ALL ON public.profit_sales TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profit_targets TO authenticated;
GRANT ALL ON public.profit_targets TO service_role;
ALTER TABLE public.profit_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profit_targets ENABLE ROW LEVEL SECURITY;
CREATE POLICY profit_sales_select ON public.profit_sales FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_module((select auth.uid()), 'zisky'::app_module)));
CREATE POLICY profit_sales_insert ON public.profit_sales FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_module((select auth.uid()), 'zisky'::app_module)));
CREATE POLICY profit_sales_update ON public.profit_sales FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_module((select auth.uid()), 'zisky'::app_module)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_module((select auth.uid()), 'zisky'::app_module)));
CREATE POLICY profit_sales_delete ON public.profit_sales FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY profit_targets_select ON public.profit_targets FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_module((select auth.uid()), 'zisky'::app_module)));
CREATE POLICY profit_targets_write ON public.profit_targets FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY profit_targets_update ON public.profit_targets FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE TRIGGER profit_sales_touch BEFORE UPDATE ON public.profit_sales FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();