CREATE TABLE public.deal_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'call' CHECK (kind IN ('call','email','meeting','sms','other')),
  contact_at timestamptz NOT NULL DEFAULT now(),
  note text NOT NULL CHECK (char_length(note) BETWEEN 1 AND 4000),
  author_id uuid DEFAULT auth.uid(),
  author_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX deal_contacts_deal_idx ON public.deal_contacts (deal_id, contact_at DESC);
CREATE INDEX deal_contacts_author_idx ON public.deal_contacts (author_id);
GRANT SELECT, INSERT, DELETE ON public.deal_contacts TO authenticated;
ALTER TABLE public.deal_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read contacts of visible deals" ON public.deal_contacts FOR SELECT TO authenticated
  USING (deal_id IN (SELECT id FROM public.deals));
CREATE POLICY "Add contacts to visible deals" ON public.deal_contacts FOR INSERT TO authenticated
  WITH CHECK (author_id = (SELECT auth.uid()) AND deal_id IN (SELECT id FROM public.deals));
CREATE POLICY "Delete own contacts or as admin" ON public.deal_contacts FOR DELETE TO authenticated
  USING (author_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));