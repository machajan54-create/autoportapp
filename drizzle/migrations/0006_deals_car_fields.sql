ALTER TABLE public.deals
  ADD COLUMN IF NOT EXISTS deal_type text NOT NULL DEFAULT 'new',
  ADD COLUMN IF NOT EXISTS test_drive_at timestamptz,
  ADD COLUMN IF NOT EXISTS trade_in_vehicle text,
  ADD COLUMN IF NOT EXISTS financing text,
  ADD COLUMN IF NOT EXISTS lost_reason text;
COMMENT ON COLUMN public.deals.value_czk IS 'DEPRECATED: pipeline value no longer used in UI';