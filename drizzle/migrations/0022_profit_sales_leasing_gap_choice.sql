ALTER TABLE public.profit_sales ADD COLUMN IF NOT EXISTS leasing_spolecnost text, ADD COLUMN IF NOT EXISTS gap_ano boolean;
COMMENT ON COLUMN public.profit_sales.leasing IS 'DEPRECATED: replaced by leasing_spolecnost';
COMMENT ON COLUMN public.profit_sales.gap IS 'DEPRECATED: replaced by gap_ano';