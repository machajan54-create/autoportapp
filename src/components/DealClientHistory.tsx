import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Mail, MessageSquare, Phone, Trash2, Users, ArrowRightLeft, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  addDealContact,
  deleteDealContact,
  listDealContacts,
  listDealStageHistory,
  DEAL_CONTACT_KINDS,
  DEAL_CONTACT_LABEL,
  DEAL_STAGE_LABEL,
} from "@/lib/deals.functions";

type Deal = { id: string; title: string; client_name?: string | null; contact?: string | null; vehicle?: string | null };

const KIND_ICON: Record<string, typeof Phone> = {
  call: Phone,
  email: Mail,
  meeting: Users,
  sms: MessageSquare,
  other: StickyNote,
};

function nowLocal() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

const fmt = (s: string) => new Date(s).toLocaleString("cs-CZ", { timeZone: "Europe/Prague", dateStyle: "medium", timeStyle: "short" });

export function DealClientHistoryDialog({ deal, onClose }: { deal: Deal | null; onClose: () => void }) {
  const qc = useQueryClient();
  const contactsFn = useServerFn(listDealContacts);
  const stagesFn = useServerFn(listDealStageHistory);
  const addFn = useServerFn(addDealContact);
  const delFn = useServerFn(deleteDealContact);
  const id = deal?.id ?? "";
  const contacts = useQuery({
    queryKey: ["deal-contacts", id],
    queryFn: () => contactsFn({ data: { deal_id: id } }),
    enabled: !!deal,
  });
  const stages = useQuery({
    queryKey: ["deal-stages", id],
    queryFn: () => stagesFn({ data: { deal_id: id } }),
    enabled: !!deal,
  });
  const [kind, setKind] = useState<string>("call");
  const [at, setAt] = useState(nowLocal());
  const [note, setNote] = useState("");

  const add = useMutation({
    mutationFn: () =>
      addFn({ data: { deal_id: id, kind: kind as never, contact_at: new Date(at).toISOString(), note } }),
    onSuccess: () => {
      toast.success("Kontakt zaznamenán");
      setNote("");
      setAt(nowLocal());
      qc.invalidateQueries({ queryKey: ["deal-contacts", id] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Kontakt se nepodařilo uložit."),
  });
  const del = useMutation({
    mutationFn: (cid: string) => delFn({ data: { id: cid } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["deal-contacts", id] }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Kontakt se nepodařilo smazat."),
  });

  type Item = { key: string; at: string; type: "contact" | "stage"; title: string; body?: string; by?: string | null; contactId?: string; mine?: boolean; kind?: string };
  const items: Item[] = [
    ...(contacts.data?.rows ?? []).map((c) => ({
      key: "c" + c.id,
      at: c.contact_at,
      type: "contact" as const,
      kind: c.kind,
      title: DEAL_CONTACT_LABEL[c.kind] || c.kind,
      body: c.note,
      by: c.author_name,
      contactId: c.id,
      mine: c.author_id === contacts.data?.userId,
    })),
    ...(stages.data?.rows ?? []).map((h) => ({
      key: "s" + h.id,
      at: h.changed_at,
      type: "stage" as const,
      title: h.from_stage
        ? `Fáze: ${DEAL_STAGE_LABEL[h.from_stage] || h.from_stage} → ${DEAL_STAGE_LABEL[h.to_stage] || h.to_stage}`
        : `Založeno ve fázi ${DEAL_STAGE_LABEL[h.to_stage] || h.to_stage}`,
      by: h.changed_by_name,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const loading = contacts.isLoading || stages.isLoading;
  const contactCount = contacts.data?.rows.length ?? 0;
  const last = contacts.data?.rows[0];

  return (
    <Dialog open={!!deal} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Karta klienta – {deal?.client_name || deal?.title}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2 rounded-md border bg-muted/40 p-3 text-sm sm:grid-cols-3">
          <div className="min-w-0"><div className="text-xs text-muted-foreground">Případ</div><div className="truncate">{deal?.title}</div></div>
          <div className="min-w-0"><div className="text-xs text-muted-foreground">Kontakt</div><div className="truncate">{deal?.contact || "—"}</div></div>
          <div className="min-w-0"><div className="text-xs text-muted-foreground">Kontaktů / poslední</div><div className="truncate">{contactCount} · {last ? fmt(last.contact_at) : "zatím žádný"}</div></div>
        </div>

        <form
          className="space-y-3 rounded-md border p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!note.trim()) return toast.error("Napište poznámku ke kontaktu.");
            add.mutate();
          }}
        >
          <div className="text-sm font-medium">Zaznamenat kontakt</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="contact-kind">Typ kontaktu</Label>
              <Select value={kind} onValueChange={setKind}>
                <SelectTrigger id="contact-kind"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DEAL_CONTACT_KINDS.map((k) => (
                    <SelectItem key={k} value={k}>{DEAL_CONTACT_LABEL[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="contact-at">Kdy</Label>
              <Input id="contact-at" type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} required />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="contact-note">Co se domluvilo</Label>
            <Textarea id="contact-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Např. klient chce nabídku na leasing, zavolat v pátek" maxLength={4000} />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={add.isPending}>{add.isPending ? "Ukládám…" : "Uložit kontakt"}</Button>
          </div>
        </form>

        <div>
          <div className="mb-2 text-sm font-medium">Historie</div>
          {loading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Načítám…</p>
          ) : items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Zatím žádné záznamy</p>
          ) : (
            <ol className="space-y-3 border-l border-border pl-5">
              {items.map((it) => {
                const Icon = it.type === "stage" ? ArrowRightLeft : KIND_ICON[it.kind || "other"] || StickyNote;
                return (
                  <li key={it.key} className="relative">
                    <span className="absolute -left-[31px] top-0 flex h-5 w-5 items-center justify-center rounded-full border bg-background">
                      <Icon className="h-3 w-3 text-primary" />
                    </span>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                      <div className="min-w-0">
                        <div className={it.type === "stage" ? "text-sm text-muted-foreground" : "text-sm font-medium"}>{it.title}</div>
                        <div className="text-xs text-muted-foreground">{fmt(it.at)}{it.by ? ` · ${it.by}` : ""}</div>
                        {it.body ? <p className="mt-1 whitespace-pre-wrap text-sm">{it.body}</p> : null}
                      </div>
                      {it.contactId && (it.mine || contacts.data?.isAdmin) ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="shrink-0"
                          aria-label="Smazat kontakt"
                          onClick={() => confirm("Smazat tento záznam kontaktu?") && del.mutate(it.contactId!)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
