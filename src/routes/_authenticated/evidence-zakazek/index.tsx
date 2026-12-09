import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "@/components/app/EmptyState";
import { useState } from "react";
import { useQueryClient, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Send, X, Droplets, ClipboardList, Pencil, Search, BellRing } from "lucide-react";
import { EvidenceOrderForm, emptyEvidenceForm } from "@/components/evidence/EvidenceOrderForm";
import { EvidenceImportDialog } from "@/components/evidence/EvidenceImportDialog";
import { getMyAccess } from "@/lib/claims.functions";
import {
  listEvidenceOrders,
  createEvidenceOrder,
  updateEvidenceOrder,
  listWashers,
  createWasher,
  updateWasher,
  deleteWasher,
  assignWasher,
  removeWashAssignment,
} from "@/lib/evidence.functions";

const evidenceAccessOptions = queryOptions({
  queryKey: ["my-access"],
  queryFn: () => getMyAccess({}),
});
const evidenceOrdersOptions = queryOptions({
  queryKey: ["evidence-orders"],
  queryFn: () => listEvidenceOrders({}),
});
const evidenceWashersOptions = queryOptions({
  queryKey: ["washers"],
  queryFn: () => listWashers({}),
});

export const Route = createFileRoute("/_authenticated/evidence-zakazek/")({
  head: () => ({ meta: [
    { title: "Evidence zakázek | Autoport" },
    { name: "description", content: "Plán předávání vozů, termíny zakázek, montáže a mytí v Autoport." },
    { property: "og:title", content: "Evidence zakázek | Autoport" },
    { property: "og:description", content: "Plán předávání vozů, termíny zakázek, montáže a mytí v Autoport." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(evidenceAccessOptions),
      context.queryClient.ensureQueryData(evidenceOrdersOptions),
      context.queryClient.ensureQueryData(evidenceWashersOptions),
    ]),
  pendingComponent: () => (
    <div className="p-8 text-sm text-muted-foreground">Načítám evidenci…</div>
  ),
  errorComponent: ({ error }: { error: any }) => (
    <div role="alert" className="p-8 text-destructive">
      {error instanceof Error ? error.message : "Načítání selhalo"}
    </div>
  ),
  component: EvidencePage,
});

const STAV_LABEL: Record<string, { label: string; cls: string }> = {
  nova: { label: "Nová", cls: "bg-primary/10 text-primary" },
  predano: { label: "Předáno", cls: "bg-secondary text-secondary-foreground" },
  zruseno: { label: "Zrušeno", cls: "bg-muted text-muted-foreground" },
};

const WASH_LABEL: Record<string, { label: string; cls: string }> = {
  pending: { label: "Čeká", cls: "bg-muted text-muted-foreground" },
  accepted: { label: "Přijato", cls: "bg-primary/10 text-primary" },
  declined: { label: "Odmítnuto", cls: "bg-destructive/10 text-destructive" },
};

function fmtDt(v?: string | null) {
  if (!v) return "";
  try {
    return new Date(v).toLocaleString("cs-CZ", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function EvidencePage() {
  const { data: access } = useSuspenseQuery(evidenceAccessOptions);
  const isAdmin = !!access?.isAdmin;

  return (
    <AdminShell requireModule="evidence_zakazek">
      <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Evidence zakázek</h1>
          <p className="text-sm text-muted-foreground">Plán předávání nových vozů a vozů CČR</p>
        </header>
        <Tabs defaultValue="orders">
          <TabsList>
            <TabsTrigger value="orders">
              <ClipboardList className="mr-2 h-4 w-4" /> Zakázky
            </TabsTrigger>
            <TabsTrigger value="washers">
              <Droplets className="mr-2 h-4 w-4" /> Myči
            </TabsTrigger>
          </TabsList>
          <TabsContent value="orders" className="mt-4">
            <OrdersTab />
          </TabsContent>
          <TabsContent value="washers" className="mt-4">
            <WashersTab isAdmin={isAdmin} />
          </TabsContent>
        </Tabs>
      </div>
    </AdminShell>
  );
}

function OrdersTab() {
  const qc = useQueryClient();
  const create = useServerFn(createEvidenceOrder);
  const update = useServerFn(updateEvidenceOrder);
  const assign = useServerFn(assignWasher);
  const removeAssign = useServerFn(removeWashAssignment);

  const { data } = useSuspenseQuery(evidenceOrdersOptions);
  const { data: washers } = useSuspenseQuery(evidenceWashersOptions);
  const refetch = () => {
    qc.invalidateQueries({ queryKey: ["evidence-orders"] });
    qc.invalidateQueries({ queryKey: ["washers"] });
  };

  const [open, setOpen] = useState(false);
  const emptyForm = emptyEvidenceForm;
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("aktivni");
  const [saving, setSaving] = useState(false);
  const [assignTarget, setAssignTarget] = useState<string | null>(null);
  const [washerPick, setWasherPick] = useState<string>("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);
      if (editingId) await update({ data: { id: editingId, patch: form } });
      else await create({ data: form });
      toast.success(editingId ? "Zakázka upravena." : "Zakázka přidána.");
      setOpen(false);
      setForm(emptyForm);
      refetch();
    } catch (err: any) {
      toast.error(err?.message ?? "Chyba při ukládání.");
    } finally { setSaving(false); }
  }

  async function changeStav(id: string, stav: "nova" | "predano" | "zruseno") {
    try {
      await update({ data: { id, patch: { stav } } });
      refetch();
    } catch (err: any) {
      toast.error(err?.message ?? "Chyba.");
    }
  }

  async function sendAssign() {
    if (!assignTarget || !washerPick) return;
    try {
      await assign({ data: { order_id: assignTarget, washer_id: washerPick } });
      toast.success("E-mail odeslán myči.");
      setAssignTarget(null);
      setWasherPick("");
      refetch();
    } catch (err: any) {
      toast.error(err?.message ?? "Odeslání selhalo.");
    }
  }

  async function dropAssign(id: string) {
    if (!confirm("Odebrat přiřazení myče?")) return;
    try {
      await removeAssign({ data: { id } });
      refetch();
    } catch (err: any) {
      toast.error(err?.message ?? "Chyba.");
    }
  }

  const filteredOrders = data.filter((row: any) => (statusFilter === "vse" || row.stav === (statusFilter === "aktivni" ? "nova" : statusFilter)) && [row.klient,row.vozidlo,row.vis,row.cislo_zakazky,row.kdo_predava,row.lokace,row.poznamka,row.montaze].some(value=>String(value ?? "").toLocaleLowerCase("cs-CZ").includes(search.toLocaleLowerCase("cs-CZ"))));

  const activeWashers = (washers ?? []).filter((w: any) => w.active);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Plán předávání · {filteredOrders.length}</h2>
        <div className="flex flex-wrap gap-2"><EvidenceImportDialog onImported={refetch}/>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" onClick={()=>{setEditingId(null);setForm(emptyForm);}}>
              <Plus className="mr-1 h-4 w-4" /> Nová zakázka
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingId ? "Upravit zakázku" : "Nová zakázka"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={submit} className="space-y-3">
              <EvidenceOrderForm form={form} onChange={setForm}/>
              <DialogFooter>
                <Button type="submit" disabled={saving}>{saving ? "Ukládám…" : "Uložit"}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-48 flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"/><Input aria-label="Hledat zakázky" className="pl-9" placeholder="Klient, vůz, VIS, zakázka…" value={search} onChange={e=>setSearch(e.target.value)}/></div>
        <Select value={statusFilter} onValueChange={setStatusFilter}><SelectTrigger className="w-44" aria-label="Filtr stavu"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="aktivni">Aktivní</SelectItem><SelectItem value="vse">Všechny</SelectItem><SelectItem value="predano">Předáno</SelectItem><SelectItem value="zruseno">Zrušeno</SelectItem></SelectContent></Select>
      </div>
      <div>
        {!filteredOrders.length ? (
          <EmptyState icon={ClipboardList} title="Žádné zakázky" description="Přidejte zakázku nebo vložte tabulku z Excelu." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1250px] text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-2">Klient</th>
                  <th className="py-2 pr-2">Vozidlo</th>
                  <th className="py-2 pr-2">VIS</th>
                  <th className="py-2 pr-2">Den</th>
                  <th className="py-2 pr-2">Hodina</th>
                  <th className="py-2 pr-2">Dokončit do</th>
                  <th className="py-2 pr-2">Kdo</th>
                  <th className="py-2 pr-2">Lokace</th>
                  <th className="py-2 pr-2">Č. zakázky</th>
                  <th className="py-2 pr-2">Poznámky</th>
                  <th className="py-2 pr-2">Specifikace montáží</th>
                  <th className="py-2 pr-2">Stav</th>
                  <th className="py-2 pr-2">Mytí</th><th className="py-2 pr-2">Úpravy</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((o: any) => {
                  const stav = STAV_LABEL[o.stav] ?? STAV_LABEL.nova;
                  return (
                    <tr key={o.id} className="border-t align-top">
                      <td className="py-2 pr-2 font-medium">{o.klient}</td>
                      <td className="py-2 pr-2">{o.vozidlo}</td>
                      <td className="py-2 pr-2 font-mono text-xs">{o.vis ?? "—"}</td>
                      <td className="py-2 pr-2">
                        {o.den ? new Date(o.den + "T12:00:00").toLocaleDateString("cs-CZ") : o.termin_text || "—"}
                      </td>
                      <td className="py-2 pr-2">{o.hodina || "—"}</td>
                      <td className="py-2 pr-2">{fmtDt(o.complete_by) || "—"}</td>
                      <td className="py-2 pr-2">{o.kdo_predava ?? "—"}</td>
                      <td className="py-2 pr-2">{o.lokace || "—"}</td>
                      <td className="py-2 pr-2 font-mono text-xs">{o.cislo_zakazky ?? "—"}</td>
                      <td className="max-w-52 whitespace-pre-wrap break-words py-2 pr-2">{o.poznamka || "—"}</td>
                      <td className="max-w-56 whitespace-pre-wrap break-words py-2 pr-2">{o.montaze || "—"}</td>
                      <td className="py-2 pr-2">
                        <Select value={o.stav} onValueChange={(v: any) => changeStav(o.id, v)}>
                          <SelectTrigger className="h-8 w-32">
                            <span
                              className={`inline-flex items-center rounded px-2 py-0.5 text-xs ${stav.cls}`}
                            >
                              {stav.label}
                            </span>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="nova">Nová</SelectItem>
                            <SelectItem value="predano">Předáno</SelectItem>
                            <SelectItem value="zruseno">Zrušeno</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="py-2 pr-2">
                        <div className="flex flex-col gap-1">
                          {(o.assignments ?? []).map((a: any) => {
                            const w = WASH_LABEL[a.status] ?? WASH_LABEL.pending;
                            return (
                              <div key={a.id} className="flex items-center gap-1">
                                <Badge className={w.cls} variant="outline">
                                  {a.washer?.name ?? "?"} · {w.label}
                                </Badge>
                                {a.status === "pending" && (a.reminder_count ?? 0) > 0 ? (
                                  <span
                                    title={`Posláno upozornění ${a.reminder_count}×`}
                                    className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground"
                                  >
                                    <BellRing className="h-3 w-3" />
                                    {a.reminder_count}
                                  </span>
                                ) : null}
                                <Button variant="ghost" size="icon"
                                  type="button"
                                  onClick={() => dropAssign(a.id)}
                                  className="text-muted-foreground hover:text-destructive"
                                  title="Odebrat"
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            );
                          })}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7"
                            onClick={() => {
                              setAssignTarget(o.id);
                              setWasherPick("");
                            }}
                          >
                            <Send className="mr-1 h-3 w-3" /> Přiřadit myče
                          </Button>
                        </div>
                      </td>
                      <td className="py-2"><Button variant="ghost" size="icon" aria-label={`Upravit zakázku ${o.klient} ${o.vis || ""}`} onClick={()=>{setEditingId(o.id);setForm(Object.fromEntries(Object.keys(emptyForm).map(key=>[key, key === "pickup_from" || key === "complete_by" ? (o[key] ? new Date(o[key]).toLocaleString("sv-SE").slice(0,16).replace(" ","T") : "") : o[key] ?? ""])) as typeof emptyForm);setOpen(true);}}><Pencil className="h-4 w-4"/></Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={!!assignTarget} onOpenChange={(o) => !o && setAssignTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Přiřadit myče</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {!activeWashers.length ? (
              <p className="text-sm text-muted-foreground">
                Žádní aktivní myči. Přidejte je v záložce „Myči".
              </p>
            ) : (
              <>
                <Label>Myč</Label>
                <Select value={washerPick} onValueChange={setWasherPick}>
                  <SelectTrigger>
                    <SelectValue placeholder="Vyberte myče" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeWashers.map((w: any) => (
                      <SelectItem key={w.id} value={w.id}>
                        {w.name} ({w.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Po odeslání obdrží myč e-mail s tlačítky Přijímám / Odmítám.
                </p>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAssignTarget(null)}>
              Zrušit
            </Button>
            <Button disabled={!washerPick} onClick={sendAssign}>
              <Send className="mr-1 h-4 w-4" /> Odeslat e-mail
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function WashersTab({ isAdmin }: { isAdmin: boolean }) {
  const qc = useQueryClient();
  const create = useServerFn(createWasher);
  const update = useServerFn(updateWasher);
  const remove = useServerFn(deleteWasher);
  const { data } = useSuspenseQuery(evidenceWashersOptions);
  const refetch = () => qc.invalidateQueries({ queryKey: ["washers"] });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await create({ data: { ...form, active: true } });
      toast.success("Myč přidán.");
      setOpen(false);
      setForm({ name: "", email: "" });
      refetch();
    } catch (err: any) {
      toast.error(err?.message ?? "Chyba.");
    }
  }

  async function toggleActive(id: string, active: boolean) {
    try {
      await update({ data: { id, patch: { active } } });
      refetch();
    } catch (err: any) {
      toast.error(err?.message ?? "Chyba.");
    }
  }

  async function del(id: string) {
    if (!confirm("Opravdu smazat myče?")) return;
    try {
      await remove({ data: { id } });
      refetch();
    } catch (err: any) {
      toast.error(err?.message ?? "Chyba.");
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Myči</CardTitle>
        {isAdmin && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="mr-1 h-4 w-4" /> Nový myč
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nový myč</DialogTitle>
              </DialogHeader>
              <form onSubmit={submit} className="space-y-3">
                <div>
                  <Label>Jméno *</Label>
                  <Input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>E-mail *</Label>
                  <Input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <DialogFooter>
                  <Button type="submit">Uložit</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </CardHeader>
      <CardContent>
        {!isAdmin && (
          <p className="mb-3 text-xs text-muted-foreground">
            Seznam myčů spravuje pouze super admin.
          </p>
        )}
        {!data?.length ? (
          <p className="text-sm text-muted-foreground">Žádní myči.</p>
        ) : (
          <div className="space-y-2">
            {data.map((w: any) => (
              <div key={w.id} className="flex items-center justify-between rounded-md border p-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="truncate font-medium">{w.name}</div>
                    {!w.active && <Badge variant="secondary">Neaktivní</Badge>}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">{w.email}</div>
                </div>
                {isAdmin && (
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleActive(w.id, !w.active)}
                    >
                      {w.active ? "Deaktivovat" : "Aktivovat"}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => del(w.id)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
