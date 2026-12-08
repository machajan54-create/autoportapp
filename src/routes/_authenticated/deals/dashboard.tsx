import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { ArrowLeft, Car, CalendarClock, AlarmClock, Trophy, TrendingUp, Sparkles } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { DealSummary } from "@/components/DealSummary";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { listDeals, DEAL_STAGES, DEAL_STAGE_LABEL, DEAL_TYPE_LABEL } from "@/lib/deals.functions";
import { computeDealStats, attentionReasons, ownerControl, ATTENTION_LABEL, type DealStatRow } from "@/lib/deals-stats";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const opts = queryOptions({ queryKey: ["deals"], queryFn: () => listDeals({}) });

export const Route = createFileRoute("/_authenticated/deals/dashboard")({
  head: () => ({
    meta: [
      { title: "Přehled obchodních případů | AUTOPORT" },
      { name: "description", content: "Přehled prodeje vozů: případy podle fází, modelů a prodejců." },
      { property: "og:title", content: "Přehled obchodních případů | AUTOPORT" },
      { property: "og:description", content: "Přehled prodeje vozů podle fází, modelů a prodejců." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(opts),
  pendingComponent: () => <div className="p-8 text-sm text-muted-foreground">Načítám přehled…</div>,
  errorComponent: ({ error }) => (
    <div role="alert" className="p-8 text-destructive">
      {error instanceof Error ? error.message : "Načítání selhalo"}
    </div>
  ),
  component: DealsDashboard,
});

function Kpi({ icon: Icon, label, value, tone }: { icon: typeof Car; label: string; value: string | number; tone?: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="h-4 w-4" /> {label}
      </div>
      <div className={`mt-1 text-2xl font-semibold ${tone ?? ""}`}>{value}</div>
    </Card>
  );
}

function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded bg-muted">
      <div className="h-full rounded bg-primary" style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
    </div>
  );
}

function DealsDashboard() {
  const { data } = useSuspenseQuery(opts);
  const allRows = (data?.rows ?? []) as unknown as (DealStatRow & { ai_summary: string | null })[];
  const [owner, setOwner] = useState("all");
  const [period, setPeriod] = useState("all");
  const owners = useMemo(
    () => [...new Set(allRows.map((r) => r.owner_name || "Nepřiřazeno"))].sort((a, b) => a.localeCompare(b, "cs")),
    [allRows],
  );
  const rows = useMemo(() => {
    const days = period === "30" ? 30 : period === "90" ? 90 : period === "365" ? 365 : 0;
    const from = days ? Date.now() - days * 86400_000 : 0;
    return allRows.filter(
      (r) =>
        (owner === "all" || (r.owner_name || "Nepřiřazeno") === owner) &&
        (!from || new Date(r.created_at).getTime() >= from || (r.stage !== "won" && r.stage !== "lost")),
    );
  }, [allRows, owner, period]);
  const s = useMemo(() => computeDealStats(rows), [rows]);
  const control = useMemo(() => ownerControl(rows), [rows]);
  const attention = useMemo(
    () =>
      rows
        .map((r) => ({ r, reasons: attentionReasons(r) }))
        .filter((x) => x.reasons.length > 0)
        .sort((a, b) => b.reasons.length - a.reasons.length)
        .slice(0, 30),
    [rows],
  );
  const stageMap = new Map(s.byStage);
  const maxStage = Math.max(1, ...s.byStage.map(([, n]) => n));
  const maxVehicle = Math.max(1, ...s.byVehicle.map(([, v]) => v.open + v.won + v.lost));

  return (
    <AdminShell requireModule="deals">
      <div className="mx-auto max-w-7xl space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <h1 className="text-xl font-semibold">Přehled obchodních případů</h1>
          </div>
          <Button variant="outline" asChild>
            <Link to="/deals">
              <ArrowLeft className="mr-1 h-4 w-4" /> Zpět na případy
            </Link>
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Select value={owner} onValueChange={setOwner}>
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
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[200px]" aria-label="Období">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Celé období</SelectItem>
              <SelectItem value="30">Posledních 30 dní</SelectItem>
              <SelectItem value="90">Posledních 90 dní</SelectItem>
              <SelectItem value="365">Poslední rok</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-3 grid-cols-2 lg:grid-cols-6">
          <Kpi icon={Car} label="Otevřené případy" value={s.open} />
          <Kpi icon={Sparkles} label="Nové tento měsíc" value={s.newThisMonth} />
          <Kpi icon={Trophy} label="Prodáno tento měsíc" value={s.wonThisMonth} tone="text-emerald-700" />
          <Kpi icon={TrendingUp} label="Úspěšnost uzavření" value={s.winRate == null ? "—" : `${s.winRate} %`} />
          <Kpi icon={CalendarClock} label="Zkušební jízdy (7 dní)" value={s.testDrivesNext7} />
          <Kpi icon={AlarmClock} label="Follow-up po termínu" value={s.overdueFollowUps} tone={s.overdueFollowUps ? "text-destructive" : ""} />
        </div>

        <Card className="p-4">
          <h2 className="mb-1 font-semibold">Kontrola prodejců</h2>
          <p className="mb-3 text-xs text-muted-foreground">
            Kolik otevřených případů má každý prodejce zanedbaných. Čím víc, tím výš v tabulce.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="text-left font-normal">Prodejce</th>
                  <th className="text-right font-normal">Otevřené</th>
                  <th className="text-right font-normal">Po termínu</th>
                  <th className="text-right font-normal">Zaseklé 14+ dní</th>
                  <th className="text-right font-normal">Bez follow-upu</th>
                  <th className="text-right font-normal">Prodáno</th>
                  <th className="text-right font-normal">Úspěšnost</th>
                </tr>
              </thead>
              <tbody>
                {control.map(([o, c]) => (
                  <tr key={o} className="border-t border-border">
                    <td className="py-1.5 font-medium">{o}</td>
                    <td className="text-right">{c.open}</td>
                    <td className={`text-right ${c.overdue ? "font-semibold text-destructive" : ""}`}>{c.overdue}</td>
                    <td className={`text-right ${c.stale ? "font-semibold text-amber-700" : ""}`}>{c.stale}</td>
                    <td className="text-right text-muted-foreground">{c.noFollowUp}</td>
                    <td className="text-right text-emerald-700">{c.won}</td>
                    <td className="text-right">{c.won + c.lost ? `${Math.round((c.won / (c.won + c.lost)) * 100)} %` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 font-semibold">Případy k řešení ({attention.length})</h2>
          {attention.length === 0 ? (
            <p className="text-sm text-muted-foreground">Všechny otevřené případy jsou v pořádku.</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {attention.map(({ r, reasons }) => (
                <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 py-2 sm:flex sm:items-center">
                  <div className="min-w-0 sm:flex-1">
                    <div className="truncate font-medium">{r.vehicle || r.title} – {r.client_name || "bez jména"}</div>
                    <div className="text-xs text-muted-foreground">
                      {r.owner_name || "Nepřiřazeno"} · {DEAL_STAGE_LABEL[r.stage]}
                    </div>
                    <DealSummary deal={r} />
                  </div>
                  <div className="flex flex-wrap justify-end gap-1">
                    {reasons.map((x) => (
                      <Badge key={x} variant={x === "overdue" ? "destructive" : "secondary"}>{ATTENTION_LABEL[x]}</Badge>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <section className="border-t border-border pt-4" aria-labelledby="deal-summaries-heading">
          <h2 id="deal-summaries-heading" className="mb-3 font-semibold">Shrnutí obchodních případů ({rows.length})</h2>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Žádné případy pro vybrané filtry.</p>
          ) : (
            <ul className="divide-y divide-border">
              {rows.map((r) => (
                <li key={r.id} className="py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-sm font-medium">{r.vehicle || r.title} – {r.client_name || "bez jména"}</h3>
                      <p className="text-xs text-muted-foreground">{r.owner_name || "Nepřiřazeno"}</p>
                    </div>
                    <Badge variant="secondary">{DEAL_STAGE_LABEL[r.stage]}</Badge>
                  </div>
                  <DealSummary deal={r} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-4">
            <h2 className="mb-3 font-semibold">Případy podle fáze</h2>
            <div className="space-y-2">
              {DEAL_STAGES.map((st) => (
                <div key={st} className="grid grid-cols-[110px_1fr_40px] items-center gap-2 text-sm">
                  <span>{DEAL_STAGE_LABEL[st]}</span>
                  <Bar value={stageMap.get(st) ?? 0} max={maxStage} />
                  <span className="text-right font-medium">{stageMap.get(st) ?? 0}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
              {s.byType.map(([t, n]) => (
                <span key={t}>{DEAL_TYPE_LABEL[t] ?? t}: <strong className="text-foreground">{n}</strong></span>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <h2 className="mb-3 font-semibold">Zájem podle modelu</h2>
            <div className="space-y-2">
              {s.byVehicle.length === 0 && <p className="text-sm text-muted-foreground">Žádná data</p>}
              {s.byVehicle.map(([v, c]) => (
                <div key={v} className="grid grid-cols-[150px_1fr_110px] items-center gap-2 text-sm">
                  <span className="truncate">{v}</span>
                  <Bar value={c.open + c.won + c.lost} max={maxVehicle} />
                  <span className="text-right text-xs text-muted-foreground">
                    {c.open} otevř. · <span className="text-emerald-700">{c.won} prod.</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <h2 className="mb-3 font-semibold">Prodejci</h2>
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="text-left font-normal">Prodejce</th>
                  <th className="text-right font-normal">Otevřené</th>
                  <th className="text-right font-normal">Prodáno</th>
                  <th className="text-right font-normal">Ztraceno</th>
                </tr>
              </thead>
              <tbody>
                {s.byOwner.map(([o, c]) => (
                  <tr key={o} className="border-t border-border">
                    <td className="py-1.5">{o}</td>
                    <td className="text-right">{c.open}</td>
                    <td className="text-right text-emerald-700">{c.won}</td>
                    <td className="text-right text-muted-foreground">{c.lost}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Card className="p-4">
            <h2 className="mb-3 font-semibold">Důvody ztráty</h2>
            {s.lostReasons.length === 0 ? (
              <p className="text-sm text-muted-foreground">Zatím žádné ztracené případy</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {s.lostReasons.map(([r, n]) => (
                  <li key={r} className="flex justify-between border-b border-border py-1">
                    <span>{r}</span>
                    <strong>{n}</strong>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}
