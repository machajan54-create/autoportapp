import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { BarChart3, ClipboardList, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { ListSkeleton } from "@/components/app/ListSkeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { getMyAccess } from "@/lib/claims.functions";
import { listWorkReports, saveWorkReport, updateWorkEntry, deleteWorkEntry } from "@/lib/work-report.functions";
import { formatWorkMinutes, parseWorkReport, todayPrague, workReportStats, workItemInput, type WorkEntry, type WorkItem } from "@/lib/work-report";
import { ADMIN_REFETCH_INTERVAL_MS } from "@/lib/polling";

const accessOptions = queryOptions({ queryKey: ["my-access"], queryFn: () => getMyAccess({}) });
function initialPeriod() {
  const today = todayPrague();
  return { from: `${today.slice(0, 7)}-01`, to: today };
}
const reportsOptions = (from: string, to: string) => queryOptions({
  queryKey: ["work-reports", from, to], queryFn: () => listWorkReports({ data: { from, to } }),
  refetchInterval: ADMIN_REFETCH_INTERVAL_MS,
});
const chartConfig = { minutes: { label: "Minuty", color: "var(--primary)" } };
const dateLabel = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString("cs-CZ");

export const Route = createFileRoute("/_authenticated/pracovni-report")({
  head: () => ({ meta: [
    { title: "Pracovní report | Autoport" },
    { name: "description", content: "Denní pracovní reporty, přehled činností a statistik odpracovaného času v Autoportu." },
    { property: "og:title", content: "Pracovní report | Autoport" },
    { property: "og:description", content: "Přehled pracovních činností, času a výsledků týmu." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  loader: async ({ context }) => {
    const access = await context.queryClient.ensureQueryData(accessOptions);
    if (access.isAdmin || access.modules.includes("work_reports")) {
      const period = initialPeriod();
      await context.queryClient.ensureQueryData(reportsOptions(period.from, period.to));
    }
  },
  pendingComponent: () => <div className="p-6"><ListSkeleton /></div>,
  errorComponent: () => <AdminShell><div role="alert" className="p-6 text-destructive">Pracovní report se nepodařilo načíst. Zkontrolujte přístup a obnovte stránku.</div></AdminShell>,
  component: WorkReportPage,
});

function WorkReportPage() {
  const { data: access } = useSuspenseQuery(accessOptions);
  const allowed = !!access.isAdmin || access.modules.includes("work_reports");
  return <AdminShell>{allowed ? <Reports /> : <div className="p-6"><EmptyState icon={ClipboardList} title="Nemáte přístup k Pracovnímu reportu" description="Požádejte administrátora o přidělení přístupu." /></div>}</AdminShell>;
}

function Reports() {
  const [period, setPeriod] = useState(initialPeriod);
  const [person, setPerson] = useState("all");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("reports");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<WorkEntry | null>(null);
  const [removing, setRemoving] = useState<WorkEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useQuery(reportsOptions(period.from, period.to));
  const qc = useQueryClient();
  const remove = useServerFn(deleteWorkEntry);
  const rows = (query.data?.rows ?? []).filter((row) => (person === "all" || row.user_id === person) && row.activity.toLocaleLowerCase("cs").includes(search.toLocaleLowerCase("cs")));
  const stats = workReportStats(rows);
  const people = query.data?.people ?? {};
  const invalidate = () => qc.invalidateQueries({ queryKey: ["work-reports"] });
  async function confirmDelete() {
    if (!removing) return;
    setBusy(true);
    try { await remove({ data: { id: removing.id } }); await invalidate(); setRemoving(null); toast.success("Položka byla smazána."); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Smazání se nepodařilo."); }
    finally { setBusy(false); }
  }
  return <div className="mx-auto max-w-7xl p-4 md:p-6">
    <PageHeader title="Pracovní report" actions={<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="mr-2 h-4 w-4" />Přidat report</Button>} />
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList className="mb-5"><TabsTrigger value="reports"><ClipboardList className="mr-2 h-4 w-4" />Reporty</TabsTrigger><TabsTrigger value="dashboard"><BarChart3 className="mr-2 h-4 w-4" />Dashboard</TabsTrigger></TabsList>
      <div className="mb-6 flex flex-wrap items-end gap-3 border-b pb-5">
        <div><Label htmlFor="report-from">Od</Label><Input id="report-from" type="date" value={period.from} onChange={(e) => setPeriod({ ...period, from: e.target.value })} className="mt-1 w-40" /></div>
        <div><Label htmlFor="report-to">Do</Label><Input id="report-to" type="date" value={period.to} onChange={(e) => setPeriod({ ...period, to: e.target.value })} className="mt-1 w-40" /></div>
        {query.data?.canSeeTeam && <div className="min-w-0 w-full sm:w-56"><Label>Zaměstnanec</Label><Select value={person} onValueChange={setPerson}><SelectTrigger aria-label="Zaměstnanec" className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Všichni zaměstnanci</SelectItem>{Object.entries(people).map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}</SelectContent></Select></div>}
        <div className="min-w-0 flex-1 basis-48"><Label htmlFor="report-search">Činnost</Label><Input id="report-search" className="mt-1" placeholder="Hledat činnost…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      </div>
      {query.isPending ? <ListSkeleton /> : query.isError ? <p role="alert" className="text-destructive">{query.error.message}</p> : <>
        <TabsContent value="reports">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Přehled činností</h2><span className="text-sm text-muted-foreground">{stats.count} položek · <strong className="text-foreground">{formatWorkMinutes(stats.minutes)}</strong></span></div>
          {!rows.length ? <EmptyState icon={ClipboardList} title="Žádné pracovní činnosti" /> : <div className="overflow-x-auto rounded-lg border bg-card"><Table><TableHeader><TableRow><TableHead>Datum</TableHead>{query.data?.canSeeTeam && <TableHead>Zaměstnanec</TableHead>}<TableHead>Činnost</TableHead><TableHead className="text-right">Čas</TableHead><TableHead className="w-24"><span className="sr-only">Akce</span></TableHead></TableRow></TableHeader><TableBody>{rows.map((row) => <TableRow key={row.id}>
            <TableCell className="whitespace-nowrap">{dateLabel(row.work_date)}</TableCell>{query.data?.canSeeTeam && <TableCell className="min-w-32">{people[row.user_id]}</TableCell>}<TableCell className="min-w-48 whitespace-normal break-words font-medium">{row.activity}</TableCell><TableCell className="whitespace-nowrap text-right font-mono">{row.minutes} min</TableCell><TableCell>{row.user_id === query.data?.userId && <div className="flex"><Button size="icon" variant="ghost" aria-label={`Upravit ${row.activity}`} title="Upravit" onClick={() => { setEditing(row); setOpen(true); }}><Pencil className="h-4 w-4" /></Button><Button size="icon" variant="ghost" aria-label={`Smazat ${row.activity}`} title="Smazat" onClick={() => setRemoving(row)}><Trash2 className="h-4 w-4 text-destructive" /></Button></div>}</TableCell>
          </TableRow>)}</TableBody></Table></div>}
        </TabsContent>
        <TabsContent value="dashboard" className="space-y-6">
          <div className="grid grid-cols-2 gap-4 border-b pb-6 lg:grid-cols-4">{[
            ["Vykázaný čas", formatWorkMinutes(stats.minutes)], ["Činností", String(stats.count)], ["Denních reportů", String(stats.reportCount)], ["Průměr na report", formatWorkMinutes(stats.reportCount ? Math.round(stats.minutes / stats.reportCount) : 0)],
          ].map(([label, value]) => <div key={label}><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-xl font-semibold tabular-nums">{value}</p></div>)}</div>
          {!rows.length ? <EmptyState icon={BarChart3} title="Pro toto období nejsou žádná data" /> : <>
            <section><h2 className="mb-4 text-lg font-semibold">Vykázaný čas po dnech</h2><ChartContainer config={chartConfig} className="h-64 w-full"><BarChart data={stats.daily}><CartesianGrid vertical={false} /><XAxis dataKey="name" tickFormatter={dateLabel} tickLine={false} axisLine={false} minTickGap={30} /><YAxis tickLine={false} axisLine={false} width={45} /><ChartTooltip content={<ChartTooltipContent labelFormatter={(value) => dateLabel(String(value))} />} /><Bar dataKey="minutes" fill="var(--color-minutes)" radius={4} isAnimationActive={false} /></BarChart></ChartContainer></section>
            <div className="grid gap-8 lg:grid-cols-2">
              {query.data?.canSeeTeam && <section><h2 className="mb-3 text-lg font-semibold">Čas podle zaměstnance</h2><Table><TableHeader><TableRow><TableHead>Zaměstnanec</TableHead><TableHead className="text-right">Činností</TableHead><TableHead className="text-right">Čas</TableHead></TableRow></TableHeader><TableBody>{stats.people.map((item) => <TableRow key={item.name}><TableCell className="break-words font-medium">{people[item.name]}</TableCell><TableCell className="text-right">{item.count}</TableCell><TableCell className="whitespace-nowrap text-right">{formatWorkMinutes(item.minutes)}</TableCell></TableRow>)}</TableBody></Table></section>}
              <section><h2 className="mb-3 text-lg font-semibold">Nejvíce času podle činnosti</h2><Table><TableHeader><TableRow><TableHead>Činnost</TableHead><TableHead className="text-right">Počet</TableHead><TableHead className="text-right">Čas</TableHead></TableRow></TableHeader><TableBody>{stats.activities.slice(0, 15).map((item) => <TableRow key={item.name}><TableCell className="break-words">{item.name}</TableCell><TableCell className="text-right">{item.count}</TableCell><TableCell className="whitespace-nowrap text-right">{formatWorkMinutes(item.minutes)}</TableCell></TableRow>)}</TableBody></Table></section>
            </div>
          </>}
        </TabsContent>
      </>}
    </Tabs>
    {open && <ReportEditor entry={editing} onClose={() => setOpen(false)} onSaved={async (date) => { setPeriod({ from: `${date.slice(0, 7)}-01`, to: date }); setPerson("all"); setSearch(""); await invalidate(); setOpen(false); }} />}
    <Dialog open={!!removing} onOpenChange={(value) => { if (!busy && !value) setRemoving(null); }}><DialogContent><DialogHeader><DialogTitle>Smazat činnost?</DialogTitle></DialogHeader><p className="break-words text-sm">{removing?.activity} · {removing?.minutes} min</p><DialogFooter><Button variant="outline" disabled={busy} onClick={() => setRemoving(null)}>Zrušit</Button><Button variant="destructive" disabled={busy} onClick={confirmDelete}>Smazat</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}

function ReportEditor({ entry, onClose, onSaved }: { entry: WorkEntry | null; onClose: () => void; onSaved: (date: string) => Promise<void> }) {
  const [date, setDate] = useState(entry?.work_date ?? todayPrague());
  const [mode, setMode] = useState("single");
  const [activity, setActivity] = useState(entry?.activity ?? "");
  const [minutes, setMinutes] = useState(String(entry?.minutes ?? 25));
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = useServerFn(saveWorkReport);
  const update = useServerFn(updateWorkEntry);
  let preview: WorkItem[] = []; let previewError = "";
  if (mode === "paste" && text.trim()) {
    try { preview = parseWorkReport(text); } catch (e) { previewError = e instanceof Error ? e.message : "Zkontrolujte seznam činností."; }
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const items = mode === "paste" ? parseWorkReport(text) : [workItemInput.parse({ activity, minutes: Number(minutes) })];
      const item = items[0];
      if (!item) throw new Error("Vyplňte činnost.");
      if (entry) await update({ data: { id: entry.id, work_date: date, item } });
      else await save({ data: { work_date: date, items } });
      await onSaved(date); toast.success(entry ? "Činnost byla upravena." : `Report byl uložen: ${items.length} položek.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Uložení se nepodařilo."); }
    finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={(value) => { if (!value && !busy) onClose(); }}><DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>{entry ? "Upravit činnost" : "Přidat pracovní report"}</DialogTitle></DialogHeader>
    <form onSubmit={submit} className="space-y-4">
      <div><Label htmlFor="report-date">Datum práce</Label><Input id="report-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="mt-1" /></div>
      {!entry && <Tabs value={mode} onValueChange={setMode}><TabsList><TabsTrigger value="single">Jedna činnost</TabsTrigger><TabsTrigger value="paste">Vložit z e-mailu</TabsTrigger></TabsList></Tabs>}
      {mode === "single" ? <><div><Label htmlFor="report-activity">Činnost</Label><Input id="report-activity" required maxLength={300} value={activity} onChange={(e) => setActivity(e.target.value)} className="mt-1" placeholder="Podklady Intercars" /></div><div><Label htmlFor="report-minutes">Doba v minutách</Label><Input id="report-minutes" type="number" required min={1} max={1440} step={1} value={minutes} onChange={(e) => setMinutes(e.target.value)} className="mt-1 w-36" /></div></> : <><Label htmlFor="report-paste">Seznam činností</Label><Textarea id="report-paste" value={text} onChange={(e) => setText(e.target.value)} className="min-h-48" placeholder={"Podklady Intercars – 25 min\nNabijení předávačka – 5 min"} />{previewError && <p role="alert" className="text-sm text-destructive">{previewError}</p>}{preview.length > 0 && <div className="border-t pt-3"><p className="mb-2 text-sm font-semibold">{preview.length} činností · {formatWorkMinutes(preview.reduce((sum, item) => sum + item.minutes, 0))}</p><ul className="max-h-40 space-y-1 overflow-y-auto text-sm text-muted-foreground">{preview.map((item, index) => <li key={index} className="flex justify-between gap-4"><span className="min-w-0 break-words">{item.activity}</span><span className="shrink-0">{item.minutes} min</span></li>)}</ul></div>}</>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Zrušit</Button><Button type="submit" disabled={busy || !!previewError}><Save className="mr-2 h-4 w-4" />{busy ? "Ukládám…" : "Uložit report"}</Button></DialogFooter>
    </form>
  </DialogContent></Dialog>;
}