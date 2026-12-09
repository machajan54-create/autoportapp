import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQueryClient, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Sparkles, Car, Plus, Pencil, Upload, History, LayoutDashboard } from "lucide-react";
import { RequestDeleteButton } from "@/components/RequestDeleteButton";
import { AdminShell } from "@/components/AdminShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  listDeals,
  createDeal,
  updateDeal,
  importDeals,
  listDealStageHistory,
  summarizeDeal,
  DEAL_STAGES,
  DEAL_STAGE_LABEL,
  DEAL_VEHICLES,
  DEAL_TYPES,
  DEAL_TYPE_LABEL,
  DEAL_FINANCING,
  DEAL_FINANCING_LABEL,
} from "@/lib/deals.functions";
import { cn } from "@/lib/utils";
import { attentionReasons, ATTENTION_LABEL } from "@/lib/deals-stats";

const dealsListOptions = queryOptions({
  queryKey: ["deals"],
  queryFn: () => listDeals({}),
});

export const Route = createFileRoute("/_authenticated/deals/")({
  head: () => ({
    meta: [
      { title: "Obchodní případy – vozy | AUTOPORT" },
      { name: "description", content: "Obchodní případy na prodej vozů: zájemci, zkušební jízdy, nabídky a follow-upy." },
      { property: "og:title", content: "Obchodní případy – vozy | AUTOPORT" },
      { property: "og:description", content: "Obchodní případy na prodej vozů." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dealsListOptions),
  pendingComponent: () => (
    <div className="p-8 text-sm text-muted-foreground">Načítám případy…</div>
  ),
  errorComponent: ({ error }: { error: any }) => (
    <div role="alert" className="p-8 text-destructive">
      {error instanceof Error ? error.message : "Načítání selhalo"}
    </div>
  ),
  component: DealsPage,
});

const STAGE_STYLE: Record<string, string> = {
  lead: "bg-muted text-foreground/80",
  contacted: "bg-primary/10 text-primary",
  offer: "bg-warning/10 text-warning-foreground",
  won: "bg-success/10 text-success",
  lost: "bg-destructive/10 text-destructive",
};

type DealRow = {
  id: string;
  title: string;
  client_name: string | null;
  contact: string | null;
  value_czk: number | string | null;
  vehicle: string | null;
  stage: string;
  expected_close_date: string | null;
  notes: string | null;
  owner_name: string | null;
  created_at: string;
  deal_type: string | null;
  test_drive_at: string | null;
  trade_in_vehicle: string | null;
  financing: string | null;
  lost_reason: string | null;
  ai_summary: string | null;
  ai_summary_at: string | null;
};

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const emptyForm = {
  title: "",
  client_name: "",
  contact: "",
  value_czk: "",
  vehicle: "",
  stage: "lead" as (typeof DEAL_STAGES)[number],
  expected_close_date: "",
  notes: "",
  deal_type: "new" as (typeof DEAL_TYPES)[number],
  test_drive_at: "",
  trade_in_vehicle: "",
  financing: "",
  lost_reason: "",
};


function DealsPage() {
  const qc = useQueryClient();
  const createFn = useServerFn(createDeal);
  const updateFn = useServerFn(updateDeal);
  const importFn = useServerFn(importDeals);
  const historyFn = useServerFn(listDealStageHistory);
  const summarizeFn = useServerFn(summarizeDeal);
  const [summarizing, setSummarizing] = useState<string | null>(null);

  async function runSummary(id: string, quiet = false) {
    setSummarizing(id);
    try {
      const res = await summarizeFn({ data: { id } });
      if (!res.ok) toast.error(res.error);
      else if (!quiet) toast.success("Shrnutí vytvořeno");
      if (res.ok) setEditing((e) => (e && e.id === id ? { ...e, ai_summary: res.summary, ai_summary_at: new Date().toISOString() } : e));
      qc.invalidateQueries({ queryKey: ["deals"] });
    } catch {
      toast.error("Shrnutí se nepodařilo vytvořit.");
    } finally {
      setSummarizing(null);
    }
  }

  const { data } = useSuspenseQuery(dealsListOptions);
  const rows = (data?.rows ?? []) as DealRow[];

  const [filter, setFilter] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DealRow | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importing, setImporting] = useState(false);
  const [historyDeal, setHistoryDeal] = useState<DealRow | null>(null);
  const [history, setHistory] = useState<
    Array<{
      id: string;
      from_stage: string | null;
      to_stage: string;
      changed_at: string;
      duration_seconds: number | null;
      changed_by_name: string | null;
    }>
  >([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [ownerFilter, setOwnerFilter] = useState("all");
  const [onlyAttention, setOnlyAttention] = useState(false);
  const owners = useMemo(
    () => [...new Set(rows.map((r) => r.owner_name || "Nepřiřazeno"))].sort((a, b) => a.localeCompare(b, "cs")),
    [rows],
  );
  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (filter === "all" || r.stage === filter) &&
          (ownerFilter === "all" || (r.owner_name || "Nepřiřazeno") === ownerFilter) &&
          (!onlyAttention || attentionReasons(r as never).length > 0),
      ),
    [rows, filter, ownerFilter, onlyAttention],
  );

  const totals = useMemo(() => {
    const open = rows.filter((r) => r.stage !== "won" && r.stage !== "lost");
    const won = rows.filter((r) => r.stage === "won");
    const now = Date.now();
    const drives = rows.filter((r) => r.test_drive_at && new Date(r.test_drive_at).getTime() >= now).length;
    return { openCount: open.length, wonCount: won.length, drives };
  }, [rows]);

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm });
    setOpen(true);
  }

  function openEdit(r: DealRow) {
    setEditing(r);
    setForm({
      title: r.title ?? "",
      client_name: r.client_name ?? "",
      contact: r.contact ?? "",
      value_czk: r.value_czk == null ? "" : String(r.value_czk),
      vehicle: r.vehicle ?? "",
      stage: (r.stage as (typeof DEAL_STAGES)[number]) ?? "lead",
      expected_close_date: r.expected_close_date ?? "",
      notes: r.notes ?? "",
      deal_type: ((r.deal_type as (typeof DEAL_TYPES)[number]) ?? "new"),
      test_drive_at: toLocalInput(r.test_drive_at),
      trade_in_vehicle: r.trade_in_vehicle ?? "",
      financing: r.financing ?? "",
      lost_reason: r.lost_reason ?? "",
    });
    setOpen(true);
  }

  async function save() {
    if (!form.vehicle.trim()) {
      toast.error("Vyberte vůz");
      return;
    }
    if (!form.client_name.trim()) {
      toast.error("Zadejte zákazníka");
      return;
    }
    const autoTitle = `${form.vehicle.trim()} – ${form.client_name.trim()}`;
    const payload = {
      title: form.title.trim() || autoTitle,
      deal_type: form.deal_type,
      test_drive_at: form.test_drive_at ? new Date(form.test_drive_at).toISOString() : null,
      trade_in_vehicle: form.trade_in_vehicle.trim() || null,
      financing: (form.financing || null) as (typeof DEAL_FINANCING)[number] | null,
      lost_reason: form.stage === "lost" ? form.lost_reason.trim() || null : null,
      client_name: form.client_name.trim() || null,
      contact: form.contact.trim() || null,
      vehicle: form.vehicle.trim() || null,
      stage: form.stage,
      expected_close_date: form.expected_close_date || null,
      notes: form.notes.trim() || null,
    };
    setSaving(true);
    try {
      if (editing) {
        const res = await updateFn({ data: { id: editing.id, ...payload } });
        res.warnings?.forEach((w) => toast.warning(w));
        toast.success("Uloženo");
      } else {
        const created = await createFn({ data: payload });
        toast.success("Vytvořeno, připravuji AI shrnutí…");
        void runSummary(created.id, true);
      }
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["deals"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Uložení selhalo");
    } finally {
      setSaving(false);
    }
  }

  async function quickStage(r: DealRow, stage: string) {
    try {
      const res = await updateFn({ data: { id: r.id, stage: stage as (typeof DEAL_STAGES)[number] } });
      res.warnings?.forEach((w) => toast.warning(w));
      toast.success(`Fáze: ${DEAL_STAGE_LABEL[stage]}`);
      qc.invalidateQueries({ queryKey: ["deals"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Změna fáze selhala");
    }
  }

  async function openHistory(r: DealRow) {
    setHistoryDeal(r);
    setHistory([]);
    setHistoryLoading(true);
    try {
      const res = await historyFn({ data: { deal_id: r.id } });
      setHistory(res.rows);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Nelze načíst historii");
    } finally {
      setHistoryLoading(false);
    }
  }

  function parseImport(text: string) {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0)
      return [] as Array<{
        title: string;
        client_name?: string;
        contact?: string;
        value_czk?: number | null;
        notes?: string;
      }>;
    const sep = lines[0].includes("\t") ? "\t" : ";";
    const splitRow = (l: string) => l.split(sep).map((c) => c.trim());
    let start = 0;
    const first = splitRow(lines[0]).map((c) => c.toLowerCase());
    const headerKeywords = ["klient", "název", "nazev", "title", "client", "jméno", "jmeno"];
    if (first.some((c) => headerKeywords.includes(c))) start = 1;
    const out: Array<{
      title: string;
      client_name?: string;
      contact?: string;
      value_czk?: number | null;
      notes?: string;
    }> = [];
    for (let i = start; i < lines.length; i++) {
      const cells = splitRow(lines[i]);
      const client = cells[0] || "";
      if (!client) continue;
      const contact = cells[1] || undefined;
      const valueRaw = cells[2] || "";
      const notes = cells[3] || undefined;
      const val = valueRaw ? Number(valueRaw.replace(/\s/g, "").replace(",", ".")) : null;
      out.push({
        title: client,
        client_name: client,
        contact,
        value_czk: val !== null && Number.isFinite(val) ? val : null,
        notes,
      });
    }
    return out;
  }

  async function doImport() {
    const rows = parseImport(importText);
    if (rows.length === 0) {
      toast.error("Žádné platné řádky k importu");
      return;
    }
    setImporting(true);
    try {
      const res = await importFn({ data: { rows } });
      toast.success(`Importováno ${res.count} klientů`);
      setImportOpen(false);
      setImportText("");
      qc.invalidateQueries({ queryKey: ["deals"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import selhal");
    } finally {
      setImporting(false);
    }
  }

  return (
    <AdminShell requireModule="deals">
      <div className="mx-auto max-w-7xl space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Car className="h-5 w-5 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Obchodní případy</h1>
          </div>
          <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link to="/deals/dashboard">
              <LayoutDashboard className="mr-1 h-4 w-4" /> Přehled
            </Link>
          </Button>
          <Button onClick={openCreate}>
            <Plus className="mr-1 h-4 w-4" /> Nový případ
          </Button>
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <Upload className="mr-1 h-4 w-4" /> Import klientů
          </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">Otevřené případy</div>
            <div className="mt-1 text-2xl font-semibold">{totals.openCount}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">Naplánované zkušební jízdy</div>
            <div className="mt-1 text-2xl font-semibold">{totals.drives}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">Prodané vozy (celkem)</div>
            <div className="mt-1 text-2xl font-semibold text-success">
              {totals.wonCount}
            </div>
          </Card>
        </div>

        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList className="flex flex-wrap">
            <TabsTrigger value="all">Vše</TabsTrigger>
            {DEAL_STAGES.map((s) => (
              <TabsTrigger key={s} value={s}>
                {DEAL_STAGE_LABEL[s]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={ownerFilter} onValueChange={setOwnerFilter}>
            <SelectTrigger className="w-[200px]" aria-label="Prodejce">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Všichni prodejci</SelectItem>
              {owners.map((o) => (
                <SelectItem key={o} value={o}>{o}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant={onlyAttention ? "default" : "outline"} size="sm" onClick={() => setOnlyAttention((v) => !v)}>
            Jen případy k řešení
          </Button>
        </div>

        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vůz</TableHead>
                <TableHead>Zákazník</TableHead>
                <TableHead>Kontakt</TableHead>
                <TableHead>Zkušební jízda</TableHead>
                <TableHead>Fáze</TableHead>
                <TableHead>V této fázi</TableHead>
                <TableHead>Předání</TableHead>
                <TableHead>Vlastník</TableHead>
                <TableHead className="text-right">Akce</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="py-8 text-center text-sm text-muted-foreground">
                    Žádné případy
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <div className="font-medium">{r.vehicle || r.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {DEAL_TYPE_LABEL[r.deal_type || "new"]}
                      {r.trade_in_vehicle ? ` · protiúčet: ${r.trade_in_vehicle}` : ""}
                    </div>
                  </TableCell>
                  <TableCell>
                    {r.client_name || "—"}
                    <div className="mt-1 flex flex-wrap gap-1">
                      {attentionReasons(r as never).map((x) => (
                        <Badge key={x} variant={x === "overdue" ? "destructive" : "secondary"} className="text-[10px]">
                          {ATTENTION_LABEL[x]}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {r.contact || "—"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {r.test_drive_at
                      ? new Date(r.test_drive_at).toLocaleString("cs-CZ", { timeZone: "Europe/Prague", dateStyle: "short", timeStyle: "short" })
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <Select value={r.stage} onValueChange={(v) => quickStage(r, v)}>
                      <SelectTrigger className="h-7 w-[130px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DEAL_STAGES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {DEAL_STAGE_LABEL[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Badge className={cn("ml-2 hidden", STAGE_STYLE[r.stage])}>
                      {DEAL_STAGE_LABEL[r.stage]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {stageDurationLabel((r as any).stage_changed_at || r.created_at)}
                  </TableCell>
                  <TableCell className="text-xs">{r.expected_close_date || "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {r.owner_name || "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openHistory(r)}
                      aria-label="Historie fází"
                    >
                      <History className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(r)}
                      aria-label="Upravit"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <RequestDeleteButton
                      entityType="deals"
                      entityId={r.id}
                      entityLabel={`Obchod: ${r.title ?? ""}`}
                      size="icon"
                      title="Požádat o smazání obchodu"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Upravit případ" : "Nový obchodní případ"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            {editing && (
              <div className="rounded-md border border-violet-200 bg-violet-50 p-3 text-sm">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 font-medium text-violet-900">
                    <Sparkles className="h-4 w-4" /> AI shrnutí
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={summarizing === editing.id}
                    onClick={() => runSummary(editing.id)}
                  >
                    {summarizing === editing.id ? "Vytvářím…" : editing.ai_summary ? "Vytvořit znovu" : "Vytvořit shrnutí"}
                  </Button>
                </div>
                {editing.ai_summary ? (
                  <p className="whitespace-pre-line text-violet-950">{editing.ai_summary}</p>
                ) : (
                  <p className="text-muted-foreground">
                    {summarizing === editing.id ? "AI připravuje shrnutí…" : "Shrnutí zatím není."}
                  </p>
                )}
                <p className="mt-1 text-[11px] text-muted-foreground">Vytvořeno AI, před použitím ověřte.</p>
              </div>
            )}
            <div>
              <Label>Typ vozu</Label>
              <Select
                value={form.deal_type}
                onValueChange={(v) => setForm({ ...form, deal_type: v as (typeof DEAL_TYPES)[number] })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEAL_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {DEAL_TYPE_LABEL[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Zákazník *</Label>
                <Input
                  value={form.client_name}
                  onChange={(e) => setForm({ ...form, client_name: e.target.value })}
                />
              </div>
              <div>
                <Label>Kontakt</Label>
                <Input
                  placeholder="telefon / email"
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Vůz *</Label>
                <Select
                  value={form.vehicle || "__none__"}
                  onValueChange={(v) => setForm({ ...form, vehicle: v === "__none__" ? "" : v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Vyberte vůz" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">— Neuvedeno —</SelectItem>
                    {DEAL_VEHICLES.map((v) => (
                      <SelectItem key={v} value={v}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Fáze</Label>
                <Select
                  value={form.stage}
                  onValueChange={(v) =>
                    setForm({ ...form, stage: v as (typeof DEAL_STAGES)[number] })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DEAL_STAGES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {DEAL_STAGE_LABEL[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {form.stage === "lost" && (
              <div>
                <Label>Důvod ztráty</Label>
                <Input
                  placeholder="např. cena, koupil jinde, dlouhá dodací lhůta"
                  value={form.lost_reason}
                  onChange={(e) => setForm({ ...form, lost_reason: e.target.value })}
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Zkušební jízda</Label>
                <Input
                  type="datetime-local"
                  value={form.test_drive_at}
                  onChange={(e) => setForm({ ...form, test_drive_at: e.target.value })}
                />
              </div>
              <div>
                <Label>Předpokládané předání</Label>
                <Input
                  type="date"
                  value={form.expected_close_date}
                  onChange={(e) => setForm({ ...form, expected_close_date: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Vůz na protiúčet</Label>
                <Input
                  placeholder="např. Škoda Octavia 2017"
                  value={form.trade_in_vehicle}
                  onChange={(e) => setForm({ ...form, trade_in_vehicle: e.target.value })}
                />
              </div>
              <div>
                <Label>Financování</Label>
                <Select
                  value={form.financing || "__none__"}
                  onValueChange={(v) => setForm({ ...form, financing: v === "__none__" ? "" : v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">— Neuvedeno —</SelectItem>
                    {DEAL_FINANCING.map((f) => (
                      <SelectItem key={f} value={f}>
                        {DEAL_FINANCING_LABEL[f]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Poznámky</Label>
              <Textarea
                rows={4}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Zrušit
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? "Ukládám…" : "Uložit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Import klientů</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <p className="text-muted-foreground">
              Vložte data oddělená středníkem nebo tabulátorem (např. zkopírovaná z Excelu).
              Sloupce: <strong>Klient; Kontakt; Hodnota (Kč); Poznámka</strong>. První řádek může
              být hlavička.
            </p>
            <Textarea
              rows={10}
              placeholder={
                "Klient;Kontakt;Hodnota;Poznámka\nJan Novák;jan@firma.cz;120000;První kontakt\nFirma s.r.o.;+420 123 456 789;;Doporučení"
              }
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="font-mono text-xs"
            />
            <div className="text-xs text-muted-foreground">
              Náhled: {parseImport(importText).length} řádků k importu
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Zrušit
            </Button>
            <Button onClick={doImport} disabled={importing}>
              {importing ? "Importuji…" : "Importovat"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!historyDeal} onOpenChange={(o) => !o && setHistoryDeal(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Historie fází – {historyDeal?.title}</DialogTitle>
          </DialogHeader>
          {historyLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Načítám…</p>
          ) : history.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Žádné záznamy</p>
          ) : (
            <ol className="relative space-y-3 border-l border-border pl-5">
              {history.map((h) => (
                <li key={h.id} className="relative">
                  <span className="absolute -left-[26px] top-1 h-3 w-3 rounded-full bg-primary" />
                  <div className="text-sm font-medium">
                    {h.from_stage ? `${DEAL_STAGE_LABEL[h.from_stage] || h.from_stage} → ` : ""}
                    {DEAL_STAGE_LABEL[h.to_stage] || h.to_stage}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(h.changed_at).toLocaleString("cs-CZ", { timeZone: "Europe/Prague" })}
                    {h.changed_by_name ? ` · ${h.changed_by_name}` : ""}
                  </div>
                  {h.duration_seconds != null && h.from_stage ? (
                    <div className="text-xs text-muted-foreground">
                      Doba v předchozí fázi: {formatSeconds(h.duration_seconds)}
                    </div>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setHistoryDeal(null)}>
              Zavřít
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "—";
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (days > 0) return `${days} d ${hours} h`;
  if (hours > 0) return `${hours} h ${mins} min`;
  if (mins > 0) return `${mins} min`;
  return `${sec} s`;
}

function stageDurationLabel(since: string | null | undefined): string {
  if (!since) return "—";
  const ms = Date.now() - new Date(since).getTime();
  if (!Number.isFinite(ms) || ms < 0) return "—";
  return formatSeconds(Math.floor(ms / 1000));
}
