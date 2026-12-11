import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { keepPreviousData, queryOptions, useMutation, useQueryClient, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { BarChart3, Pencil, Plus, Search, Target, Trash2, TrendingUp } from "lucide-react";
import { ZiskyStats } from "@/components/ZiskyStats";
import { AdminShell } from "@/components/AdminShell";
import { EmptyState } from "@/components/app/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getMyAccess } from "@/lib/claims.functions";
import { deleteProfitExtra, deleteProfitSale, listProfits, saveProfitExtra, saveProfitSale, setProfitTarget } from "@/lib/zisky.functions";
import { EXTRA_KINDS, LEASING_COMPANIES, MONTHS_CS, currentProfitYear, czk, nakup, profitYears, sumExtras, summarize, zisk, ziskSBonusem, type ProfitExtraKind, type ProfitSale } from "@/lib/zisky";

type ProfitsData = Awaited<ReturnType<typeof listProfits>>;
const EMPTY_PROFITS: ProfitsData = { sales: [], extras: [], targets: {}, years: [] };
const accessOptions = queryOptions({ queryKey: ["my-access"], queryFn: () => getMyAccess({}) });
const profitsOptions = (year: number) =>
  queryOptions({ queryKey: ["profits", year], queryFn: () => listProfits({ data: { year } }) });

export const Route = createFileRoute("/_authenticated/zisky/")({
  head: () => ({
    meta: [
      { title: "Zisky | Autoport" },
      { name: "description", content: "Zisky z prodeje nových vozů, plnění měsíčních cílů a výsledky prodejců." },
      { property: "og:title", content: "Zisky | Autoport" },
      { property: "og:description", content: "Zisky z prodeje nových vozů, plnění měsíčních cílů a výsledky prodejců." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(accessOptions),
      context.queryClient.ensureQueryData(profitsOptions(currentProfitYear())),
    ]),
  pendingComponent: () => <div className="p-8 text-sm text-muted-foreground">Načítám zisky…</div>,
  errorComponent: ({ error }: { error: unknown }) => (
    <div role="alert" className="p-8 text-destructive">
      {error instanceof Error ? error.message : "Načítání selhalo"}
    </div>
  ),
  notFoundComponent: () => <div className="p-8">Stránka nenalezena.</div>,
  component: ZiskyPage,
});

const MONEY_FIELDS: { key: keyof ProfitSale; label: string }[] = [
  { key: "faktura", label: "Faktura Citroën" },
  { key: "participace", label: "Participace" },
  { key: "prodej", label: "Prodej" },
  { key: "naklady", label: "Náklady" },
  { key: "dobropisy", label: "Nárokové dobropisy" },
  { key: "nenarokove", label: "Nenárokové dobropisy (SPZ)" },
  { key: "sleva", label: "Leasingová sleva" },
  { key: "provize", label: "Provize z financování" },
  { key: "bonus", label: "Cílový bonus" },
  { key: "doplnkove", label: "Doplňkové služby" },
];

type Form = Record<string, string | boolean>;

function toForm(s: Partial<ProfitSale> | null, month: number): Form {
  const f: Form = {
    month: String(s?.month ?? month),
    model: s?.model ?? "", vis: s?.vis ?? "", prodejce: s?.prodejce ?? "",
    zakaznik: s?.zakaznik ?? "", kanal: s?.kanal ?? "", poznamka: s?.poznamka ?? "",
    counts: s?.counts ?? true, prihlaseno: s?.prihlaseno ?? false, ddg: s?.ddg ?? false, leasing_spolecnost: s?.leasing_spolecnost ?? "", gap_ano: s?.gap_ano == null ? "" : s.gap_ano ? "ano" : "ne",
  };
  for (const m of MONEY_FIELDS) {
    const v = s?.[m.key];
    f[m.key] = typeof v === "number" ? String(v) : "";
  }
  return f;
}

function ZiskyPage() {
  const { data: access } = useSuspenseQuery(accessOptions);
  const [year, setYear] = useState(currentProfitYear());
  const profits = useQuery({ ...profitsOptions(year), placeholderData: keepPreviousData });
  const raw = profits.data ?? EMPTY_PROFITS;
  const data: ProfitsData = { ...raw, years: profitYears(raw.years, year) };
  const isAdmin = !!access?.isAdmin;
  const qc = useQueryClient();
  const [month, setMonth] = useState<string>(String(Math.min(12, new Date().getMonth() + 1)));
  const [q, setQ] = useState("");
  const [seller, setSeller] = useState("all");
  const [editing, setEditing] = useState<ProfitSale | "new" | null>(null);
  const [form, setForm] = useState<Form>({});
  const [targetOpen, setTargetOpen] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [targetVal, setTargetVal] = useState("");

  const save = useServerFn(saveProfitSale);
  const del = useServerFn(deleteProfitSale);
  const saveTarget = useServerFn(setProfitTarget);
  const invalidate = () => qc.invalidateQueries({ queryKey: ["profits"] });

  const monthNum = month === "all" ? null : Number(month);
  const periodSales = data.sales.filter((s) => monthNum === null || s.month === monthNum);
  const target = monthNum === null
    ? Object.values(data.targets).reduce((a, b) => a + b, 0)
    : data.targets[monthNum] ?? 0;
  const summary = useMemo(() => summarize(periodSales, target), [periodSales, target]);
  const sellers = useMemo(
    () => [...new Set(data.sales.map((s) => s.prodejce).filter((v): v is string => !!v))].sort(),
    [data.sales],
  );
  const term = q.trim().toLowerCase();
  const rows = periodSales.filter(
    (s) =>
      (seller === "all" || s.prodejce === seller) &&
      (!term || [s.model, s.vis, s.zakaznik, s.prodejce].some((v) => v?.toLowerCase().includes(term))),
  );

  const saveMut = useMutation({
    mutationFn: () => {
      const values: Record<string, unknown> = {
        year, month: Number(form["month"]),
        counts: !!form["counts"], prihlaseno: !!form["prihlaseno"], ddg: !!form["ddg"], leasing_spolecnost: form["leasing_spolecnost"] || null, gap_ano: form["gap_ano"] === "" ? null : form["gap_ano"] === "ano",
      };
      for (const k of ["model", "vis", "prodejce", "zakaznik", "kanal", "poznamka"]) {
        const v = String(form[k] ?? "").trim();
        values[k] = v || null;
      }
      for (const m of MONEY_FIELDS) {
        const raw = String(form[m.key] ?? "").replace(/\s/g, "").replace(",", ".");
        values[m.key] = raw === "" ? null : Number(raw);
        if (raw !== "" && !Number.isFinite(values[m.key] as number)) throw new Error(`Pole „${m.label}“ musí být číslo.`);
      }
      return save({ data: { ...(editing && editing !== "new" ? { id: editing.id } : {}), values: values as never } });
    },
    onSuccess: () => { toast.success("Uloženo"); setEditing(null); void invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Uložení se nepodařilo."),
  });
  const delMut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => { toast.success("Záznam smazán"); setEditing(null); void invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Smazání se nepodařilo."),
  });
  const [extraOpen, setExtraOpen] = useState(false);
  const [extra, setExtra] = useState<{ month: string; kind: ProfitExtraKind; amount: string; poznamka: string }>({ month: "1", kind: "bonus_mesicni", amount: "", poznamka: "" });
  const saveExtra = useServerFn(saveProfitExtra);
  const delExtra = useServerFn(deleteProfitExtra);
  const extraMut = useMutation({
    mutationFn: () => {
      const amount = Number(extra.amount.replace(/\s/g, "").replace(",", "."));
      if (!extra.amount.trim() || !Number.isFinite(amount)) throw new Error("Částka musí být číslo.");
      return saveExtra({ data: { year, month: Number(extra.month), kind: extra.kind, amount, poznamka: extra.poznamka.trim() || null } });
    },
    onSuccess: () => { toast.success("Položka přidána"); setExtraOpen(false); void invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Uložení se nepodařilo."),
  });
  const delExtraMut = useMutation({
    mutationFn: (id: string) => delExtra({ data: { id } }),
    onSuccess: () => { toast.success("Položka smazána"); void invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Smazání se nepodařilo."),
  });
  const targetMut = useMutation({
    mutationFn: () => saveTarget({ data: { year, month: monthNum ?? 1, target: Number(targetVal) || 0 } }),
    onSuccess: () => { toast.success("Cíl uložen"); setTargetOpen(false); void invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Uložení cíle se nepodařilo."),
  });

  const openEdit = (s: ProfitSale | "new") => {
    setEditing(s);
    setForm(toForm(s === "new" ? null : s, monthNum ?? 1));
  };
  const pct = Math.round(summary.plneni * 100);
  const periodExtras = data.extras.filter((e) => monthNum === null || e.month === monthNum);
  const extrasTotal = sumExtras(data.extras, monthNum);

  return (
    <AdminShell requireModule="zisky">
      <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight md:text-3xl">
              <TrendingUp className="h-6 w-6 shrink-0 text-primary" /> Zisky {year}
            </h1>
            <p className="text-sm text-muted-foreground">Prodané nové vozy, plnění cílů a zisk po prodejcích</p>
          </div>
          <div className="flex shrink-0 gap-2">
          <Button variant={showStats ? "default" : "outline"} onClick={() => setShowStats((v) => !v)} aria-pressed={showStats}>
            <BarChart3 className="mr-1 h-4 w-4" /> Dashboard
          </Button>
          <Button onClick={() => openEdit("new")} className="shrink-0">
            <Plus className="mr-1 h-4 w-4" /> Přidat vůz
          </Button>
          </div>
        </header>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger className="w-28" aria-label="Rok"><SelectValue /></SelectTrigger>
            <SelectContent>{data.years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="w-44" aria-label="Období"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Celý rok</SelectItem>
              {MONTHS_CS.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={seller} onValueChange={setSeller}>
            <SelectTrigger className="w-44" aria-label="Prodejce"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Všichni prodejci</SelectItem>
              {sellers.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="relative w-full min-w-0 sm:w-auto sm:max-w-xs sm:flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Model, VIS, zákazník…" className="pl-8" />
          </div>
          {profits.isPlaceholderData && <span className="text-xs text-muted-foreground">Načítám data…</span>}
        </div>

        {showStats && (
          <ZiskyStats sales={data.sales} periodSales={periodSales} targets={data.targets} extras={data.extras} />
        )}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-1"><CardTitle className="text-sm font-medium text-muted-foreground">Předáno / cíl</CardTitle></CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">{summary.kusy} / {summary.target}</div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div className={pct >= 100 ? "h-full bg-success" : pct >= 70 ? "h-full bg-warning" : "h-full bg-destructive"} style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                <span>{pct} % · zbývá {summary.zbyva}</span>
                {isAdmin && monthNum !== null && (
                  <button type="button" className="inline-flex items-center gap-1 text-primary hover:underline" onClick={() => { setTargetVal(String(target)); setTargetOpen(true); }}>
                    <Target className="h-3 w-3" /> Upravit cíl
                  </button>
                )}
              </div>
            </CardContent>
          </Card>
          <Kpi label="Zisk" value={czk(summary.zisk)} />
          <Kpi label="Zisk vč. bonusu" value={czk(summary.ziskSBonusem)} />
          <Kpi label="Celkový zisk vč. bonusů a příspěvků" value={czk(summary.ziskSBonusem + extrasTotal)} />
        </div>

        <Card>
          <CardHeader className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 space-y-0">
            <CardTitle className="text-base">Bonusy a příspěvky ({czk(extrasTotal)})</CardTitle>
            <Button size="sm" variant="outline" onClick={() => { setExtra({ month: String(monthNum ?? 1), kind: "bonus_mesicni", amount: "", poznamka: "" }); setExtraOpen(true); }}>
              <Plus className="mr-1 h-4 w-4" /> Přidat
            </Button>
          </CardHeader>
          <CardContent>
            {periodExtras.length === 0 ? (
              <p className="text-sm text-muted-foreground">V tomto období nejsou žádné bonusy ani příspěvky.</p>
            ) : (
              <ul className="divide-y">
                {periodExtras.map((e) => (
                  <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 py-2 text-sm">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{EXTRA_KINDS.find((k) => k.key === e.kind)?.label}</div>
                      <div className="truncate text-xs text-muted-foreground">{MONTHS_CS[e.month - 1]}{e.poznamka ? ` · ${e.poznamka}` : ""}</div>
                    </div>
                    <div className="font-semibold tabular-nums">{czk(e.amount)}</div>
                    {isAdmin ? (
                      <Button size="icon" variant="ghost" aria-label="Smazat položku" onClick={() => { if (confirm("Opravdu smazat tuto položku?")) delExtraMut.mutate(e.id); }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    ) : <span />}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Dialog open={extraOpen} onOpenChange={setExtraOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Přidat bonus nebo příspěvek</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Druh</Label>
                <Select value={extra.kind} onValueChange={(v) => setExtra({ ...extra, kind: v as ProfitExtraKind })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{EXTRA_KINDS.map((k) => <SelectItem key={k.key} value={k.key}>{k.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Měsíc</Label>
                <Select value={extra.month} onValueChange={(v) => setExtra({ ...extra, month: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{MONTHS_CS.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="x-amount">Částka (Kč)</Label>
                <Input id="x-amount" inputMode="decimal" value={extra.amount} onChange={(e) => setExtra({ ...extra, amount: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="x-note">Poznámka</Label>
                <Input id="x-note" value={extra.poznamka} maxLength={500} onChange={(e) => setExtra({ ...extra, poznamka: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => extraMut.mutate()} disabled={extraMut.isPending}>Uložit</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Card>
          <CardHeader><CardTitle className="text-base">Prodejci</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Prodejce</TableHead><TableHead className="text-right">Předáno</TableHead>
                <TableHead className="text-right">Zisk</TableHead><TableHead className="hidden text-right sm:table-cell">Zisk vč. bonusu</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {summary.sellers.map((s) => (
                  <TableRow key={s.prodejce}>
                    <TableCell className="font-medium">{s.prodejce}</TableCell>
                    <TableCell className="text-right tabular-nums">{s.kusy}</TableCell>
                    <TableCell className="text-right tabular-nums">{czk(s.zisk)}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{czk(s.ziskSBonusem)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Vozy ({rows.length})</CardTitle></CardHeader>
          <CardContent className="p-0 md:p-6 md:pt-0">
            {rows.length === 0 ? (
              <EmptyState icon={TrendingUp} title="Žádné vozy" description="V tomto období nejsou žádné prodané vozy. Přidejte první tlačítkem Přidat vůz." />
            ) : (
              <>
                <div className="divide-y md:hidden">
                  {rows.map((s) => (
                    <button key={s.id} type="button" onClick={() => openEdit(s)} className="block w-full p-4 text-left">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                        <div className="min-w-0">
                          <div className="truncate font-medium">{s.zakaznik ?? "—"}</div>
                          <div className="truncate text-xs text-muted-foreground">{monthNum === null ? `${MONTHS_CS[s.month - 1]} · ` : ""}{s.model} · <span className="font-mono">{s.vis}</span> · {s.prodejce}</div>
                        </div>
                        <div className={`text-right font-semibold tabular-nums ${zisk(s) < 0 ? "text-destructive" : ""}`}>{czk(zisk(s))}</div>
                      </div>
                      {s.ddg && <div className="mt-1 text-xs font-medium text-success">DDG ✓</div>}
                      {!s.counts && <div className="mt-1 text-xs text-muted-foreground">Nezapočítává se do cíle</div>}
                    </button>
                  ))}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>Měsíc</TableHead><TableHead>Model</TableHead><TableHead>VIS</TableHead>
                      <TableHead>Prodejce</TableHead><TableHead>Zákazník</TableHead><TableHead>DDG</TableHead>
                      <TableHead className="text-right">Nákup</TableHead><TableHead className="text-right">Prodej</TableHead>
                      <TableHead className="text-right">Zisk</TableHead><TableHead className="text-right">Vč. bonusu</TableHead><TableHead />
                    </TableRow></TableHeader>
                    <TableBody>
                      {rows.map((s) => (
                        <TableRow key={s.id} className={s.counts ? "" : "opacity-60"}>
                          <TableCell>{MONTHS_CS[s.month - 1]}</TableCell>
                          <TableCell>{s.model}</TableCell>
                          <TableCell className="font-mono text-xs">{s.vis}</TableCell>
                          <TableCell>{s.prodejce}</TableCell>
                          <TableCell className="max-w-[14rem] truncate">{s.zakaznik}</TableCell>
                          <TableCell>{s.ddg ? <span className="font-medium text-success">✓</span> : <span className="text-muted-foreground">—</span>}</TableCell>
                          <TableCell className="text-right tabular-nums">{s.faktura != null ? czk(nakup(s)) : "—"}</TableCell>
                          <TableCell className="text-right tabular-nums">{s.prodej != null ? czk(s.prodej) : "—"}</TableCell>
                          <TableCell className={`text-right font-semibold tabular-nums ${zisk(s) < 0 ? "text-destructive" : ""}`}>{czk(zisk(s))}</TableCell>
                          <TableCell className="text-right tabular-nums">{czk(ziskSBonusem(s))}</TableCell>
                          <TableCell>
                            <Button size="icon" variant="ghost" aria-label="Upravit" onClick={() => openEdit(s)}><Pencil className="h-4 w-4" /></Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editing === "new" ? "Nový prodaný vůz" : "Upravit vůz"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Měsíc</Label>
              <Select value={String(form["month"] ?? "1")} onValueChange={(v) => setForm({ ...form, month: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{MONTHS_CS.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {[["model", "Model"], ["vis", "VIS"], ["prodejce", "Prodejce"], ["zakaznik", "Zákazník"], ["kanal", "Prodejní kanál"]].map(([k, l]) => (
              <div key={k} className="space-y-1">
                <Label htmlFor={`z-${k}`}>{l}</Label>
                <Input id={`z-${k}`} value={String(form[k!] ?? "")} onChange={(e) => setForm({ ...form, [k!]: e.target.value })} />
              </div>
            ))}
            <div className="space-y-1">
              <Label>Leasing</Label>
              <Select value={String(form["leasing_spolecnost"] || "none")} onValueChange={(v) => setForm({ ...form, leasing_spolecnost: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Bez leasingu</SelectItem>
                  {LEASING_COMPANIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>GAP</Label>
              <Select value={String(form["gap_ano"] || "none")} onValueChange={(v) => setForm({ ...form, gap_ano: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Neuvedeno</SelectItem>
                  <SelectItem value="ano">Ano</SelectItem>
                  <SelectItem value="ne">Ne</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {MONEY_FIELDS.map((m) => (
              <div key={m.key} className="space-y-1">
                <Label htmlFor={`z-${m.key}`}>{m.label} (Kč)</Label>
                <Input id={`z-${m.key}`} inputMode="decimal" value={String(form[m.key] ?? "")} onChange={(e) => setForm({ ...form, [m.key]: e.target.value })} />
              </div>
            ))}
            <label className="flex items-center gap-2 text-sm"><Switch checked={!!form["counts"]} onCheckedChange={(v) => setForm({ ...form, counts: v })} /> Započítat do cíle</label>
            <label className="flex items-center gap-2 text-sm"><Switch checked={!!form["prihlaseno"]} onCheckedChange={(v) => setForm({ ...form, prihlaseno: v })} /> Přihlášeno</label>
            <label className="flex items-center gap-2 text-sm"><Switch checked={!!form["ddg"]} onCheckedChange={(v) => setForm({ ...form, ddg: v })} /> DDG</label>
          </div>
          <DialogFooter className="gap-2">
            {isAdmin && editing && editing !== "new" && (
              <Button variant="outline" className="text-destructive" onClick={() => { if (confirm("Opravdu smazat tento záznam?")) delMut.mutate(editing.id); }}>
                <Trash2 className="mr-1 h-4 w-4" /> Smazat
              </Button>
            )}
            <Button variant="outline" onClick={() => setEditing(null)}>Zrušit</Button>
            <Button onClick={() => saveMut.mutate()} disabled={saveMut.isPending}>Uložit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={targetOpen} onOpenChange={setTargetOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Cíl na {monthNum ? MONTHS_CS[monthNum - 1] : ""}</DialogTitle></DialogHeader>
          <Label htmlFor="z-target">Počet vozů</Label>
          <Input id="z-target" inputMode="numeric" value={targetVal} onChange={(e) => setTargetVal(e.target.value)} />
          <DialogFooter><Button onClick={() => targetMut.mutate()} disabled={targetMut.isPending}>Uložit cíl</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader className="pb-1"><CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle></CardHeader>
      <CardContent><div className="text-2xl font-bold tabular-nums">{value}</div></CardContent>
    </Card>
  );
}
