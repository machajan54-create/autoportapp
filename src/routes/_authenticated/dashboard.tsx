import { ADMIN_REFETCH_INTERVAL_MS } from "@/lib/polling";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/AdminShell";
import { listClaims, getMyAccess } from "@/lib/claims.functions";
import { listVykupy, formatKc, marze } from "@/lib/vykupy";
import { listEmployees } from "@/lib/claims.functions";
import { listDefects } from "@/lib/defects.functions";
import { listDeals, DEAL_STAGE_LABEL } from "@/lib/deals.functions";
import { listVehicles, listEntries } from "@/lib/logbook.functions";
import { listSuppliers, listPurchases } from "@/lib/approvals.functions";
import {
  listEmployees as listDochazkaEmployees,
  listRecords as listDochazkaRecords,
  listAbsences as listDochazkaAbsences,
} from "@/lib/dochazka.functions";
import {
  FolderOpen,
  AlertCircle,
  AlertTriangle,
  LogIn,
  Timer,
  PalmtreeIcon,
  Trophy,
  Wrench,
  FileWarning,
  ArrowRight,
  Briefcase,
  BookOpen,
  CheckSquare,
  Car as CarIcon,
  Fuel,
  Plus,
  ClipboardList,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getStorageUsage } from "@/lib/storage-usage.functions";
import { formatBytes, WARN_PCT } from "@/lib/storage-usage";

function StorageUsageCard() {
  const fetchUsage = useServerFn(getStorageUsage);
  const { data } = useQuery({
    queryKey: ["dashboard", "storage-usage"],
    queryFn: () => fetchUsage(),
    refetchInterval: ADMIN_REFETCH_INTERVAL_MS,
  });
  if (!data) return null;
  const bar =
    data.level === "critical" ? "bg-destructive" : data.level === "warn" ? "bg-warning" : "bg-success";
  return (
    <div
      className={cn(
        "mt-6 rounded-2xl border bg-card p-4 shadow-card",
        data.level === "critical" ? "border-destructive/30" : data.level === "warn" ? "border-warning/30" : "border-border",
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-bold text-foreground">Místo v databázi</p>
        <p className="text-sm font-semibold text-foreground/80">
          {formatBytes(data.dbBytes)} z {formatBytes(data.limitBytes)} ({data.pct} %)
        </p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", bar)} style={{ width: `${Math.min(100, data.pct)}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Soubory (fotky, dokumenty): {formatBytes(data.filesBytes)}.{" "}
        {data.level === "critical"
          ? "Kriticky málo místa — je potřeba zvětšit disk databáze."
          : data.level === "warn"
            ? "Místo se blíží limitu — naplánujte zvětšení disku."
            : `Upozornění se zobrazí od ${WARN_PCT} % využití.`}
      </p>
    </div>
  );
}


export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Přehled | Autoport APP" },
      { name: "description", content: "Souhrnný přehled obchodních případů, úkolů a provozu Autoport." },
      { property: "og:title", content: "Přehled | Autoport APP" },
      { property: "og:description", content: "Souhrnný přehled obchodních případů, úkolů a provozu Autoport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const fetchAccess = useServerFn(getMyAccess);
  const fetchClaims = useServerFn(listClaims);
  const fetchEmployees = useServerFn(listEmployees);
  const { data: access, isLoading: aLoad } = useQuery({
    queryKey: ["my-access"],
    queryFn: () => fetchAccess({}),
  });

  const isAdmin = !!access?.isAdmin;

  const { data: claims } = useQuery({
    queryKey: ["claims"],
    queryFn: () => fetchClaims({}),
    enabled: isAdmin,
  });
  const { data: vykupy } = useQuery({
    queryKey: ["vykupy"],
    queryFn: () => listVykupy(),
    enabled: isAdmin,
  });
  const { data: employees } = useQuery({
    queryKey: ["employees"],
    queryFn: () => fetchEmployees({}),
    enabled: isAdmin,
  });

  // Docházka
  const fetchDochEmp = useServerFn(listDochazkaEmployees);
  const fetchDochRec = useServerFn(listDochazkaRecords);
  const fetchDochAbs = useServerFn(listDochazkaAbsences);
  const fetchDefects = useServerFn(listDefects);
  const today = new Date().toISOString().slice(0, 10);
  const monthFrom = today.slice(0, 7) + "-01";
  const yearFrom = today.slice(0, 4) + "-01-01";
  const { data: dochEmps } = useQuery({
    queryKey: ["dash", "doch", "emps"],
    queryFn: () => fetchDochEmp({}),
    enabled: isAdmin,
  });
  const { data: dochRecs } = useQuery({
    queryKey: ["dash", "doch", "recs", monthFrom],
    queryFn: () => fetchDochRec({ data: { from: monthFrom } }),
    enabled: isAdmin,
  });
  const { data: dochAbs } = useQuery({
    queryKey: ["dash", "doch", "abs"],
    queryFn: () => fetchDochAbs({}),
    enabled: isAdmin,
  });
  const { data: dochYearRecs } = useQuery({
    queryKey: ["dash", "doch", "year", yearFrom],
    queryFn: () => fetchDochRec({ data: { from: yearFrom } }),
    enabled: isAdmin,
  });
  const { data: defects } = useQuery({
    queryKey: ["dash", "defects"],
    queryFn: () => fetchDefects({}),
    enabled: isAdmin,
  });

  // Obchodní případy
  const fetchDeals = useServerFn(listDeals);
  const { data: dealsData } = useQuery({
    queryKey: ["dash", "deals"],
    queryFn: () => fetchDeals({}),
    enabled: isAdmin,
  });

  // Kniha jízd
  const fetchLogVehicles = useServerFn(listVehicles);
  const fetchLogEntries = useServerFn(listEntries);
  const { data: logVehiclesData } = useQuery({
    queryKey: ["dash", "logbook", "vehicles"],
    queryFn: () => fetchLogVehicles({}),
    enabled: isAdmin,
  });
  const { data: logEntriesData } = useQuery({
    queryKey: ["dash", "logbook", "entries"],
    queryFn: () => fetchLogEntries({}),
    enabled: isAdmin,
  });

  // Schvalování
  const fetchSuppliers = useServerFn(listSuppliers);
  const fetchPurchases = useServerFn(listPurchases);
  const { data: suppliersData } = useQuery({
    queryKey: ["dash", "suppliers"],
    queryFn: () => fetchSuppliers({}),
    enabled: isAdmin,
  });
  const { data: purchasesData } = useQuery({
    queryKey: ["dash", "purchases"],
    queryFn: () => fetchPurchases({}),
    enabled: isAdmin,
  });

  const dochStats = useMemo(() => {
    const recs = dochRecs ?? [];
    const todayRecs = recs.filter((r: any) => r.date === today);
    const inWork = todayRecs.filter((r: any) => !r.check_out).length;
    const totalHours = recs.reduce((s: number, r: any) => s + Number(r.hours_worked ?? 0), 0);
    const pendingAbs = (dochAbs ?? []).filter((a: any) => a.status === "pending").length;
    const activeEmps = (dochEmps ?? []).filter((e: any) => e.active).length;
    // Top 5 by hours (month)
    const byEmp = new Map<string, number>();
    recs.forEach((r: any) => {
      byEmp.set(r.employee_id, (byEmp.get(r.employee_id) ?? 0) + Number(r.hours_worked ?? 0));
    });
    const top = Array.from(byEmp.entries())
      .map(([id, hours]) => ({
        id,
        name: (dochEmps ?? []).find((e: any) => e.id === id)?.name ?? "Neznámý",
        hours,
      }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 5);
    return { inWork, totalHours, pendingAbs, activeEmps, top };
  }, [dochRecs, dochAbs, dochEmps, today]);

  const dppWarnings = useMemo(() => {
    if (!dochEmps || !dochYearRecs)
      return [] as { id: string; name: string; hours: number; over: boolean }[];
    const dpp = (dochEmps as any[]).filter(
      (e) =>
        ((e.employment_types as string[]) ?? []).some((t) => String(t).toUpperCase() === "DPP") &&
        e.active,
    );
    const map = new Map<string, number>();
    for (const r of dochYearRecs as any[]) {
      map.set(r.employee_id, (map.get(r.employee_id) ?? 0) + Number(r.hours_worked ?? 0));
    }
    return dpp
      .map((e) => ({ id: e.id, name: e.name, hours: map.get(e.id) ?? 0 }))
      .filter((x) => x.hours >= 270)
      .map((x) => ({ ...x, over: x.hours >= 300 }))
      .sort((a, b) => b.hours - a.hours);
  }, [dochEmps, dochYearRecs]);

  const defectStats = useMemo(() => {
    const rows = (defects?.rows ?? []) as any[];
    return {
      open: rows.filter((d) => d.status === "new" || d.status === "in_progress").length,
      critical: rows.filter(
        (d) => d.priority === "critical" && d.status !== "closed" && d.status !== "resolved",
      ).length,
      resolved: rows.filter((d) => d.status === "resolved" || d.status === "closed").length,
    };
  }, [defects]);

  const dealStats = useMemo(() => {
    const rows = ((dealsData as any)?.rows ?? []) as any[];
    const byStage = new Map<string, { count: number; value: number }>();
    let pipeline = 0;
    let won = 0;
    let wonCount = 0;
    for (const d of rows) {
      const v = Number(d.value_czk ?? 0);
      const cur = byStage.get(d.stage) ?? { count: 0, value: 0 };
      cur.count += 1;
      cur.value += v;
      byStage.set(d.stage, cur);
      if (d.stage !== "won" && d.stage !== "lost") pipeline += v;
      if (d.stage === "won") {
        won += v;
        wonCount += 1;
      }
    }
    return { total: rows.length, byStage, pipeline, won, wonCount };
  }, [dealsData]);

  const logbookStats = useMemo(() => {
    const vehicles = ((logVehiclesData as any)?.rows ?? []) as any[];
    const entries = ((logEntriesData as any)?.rows ?? []) as any[];
    const monthPrefix = today.slice(0, 7);
    let km = 0,
      liters = 0,
      cost = 0,
      refuels = 0;
    for (const e of entries) {
      if (!String(e.entry_date ?? "").startsWith(monthPrefix)) continue;
      km += Number(e.km_driven ?? 0);
      const l = Number(e.fuel_liters ?? 0);
      if (l > 0) refuels += 1;
      liters += l;
      cost += Number(e.fuel_cost_czk ?? 0);
    }
    return {
      vehiclesActive: vehicles.filter((v) => v.active).length,
      vehiclesTotal: vehicles.length,
      km,
      liters,
      cost,
      refuels,
    };
  }, [logVehiclesData, logEntriesData, today]);

  const approvalsStats = useMemo(() => {
    const sup = (suppliersData ?? []) as any[];
    const pur = (purchasesData ?? []) as any[];
    const pSup = sup.filter((s) => s.status === "pending").length;
    const pPur = pur.filter((p) => p.status === "pending").length;
    const pendingValue = pur
      .filter((p) => p.status === "pending")
      .reduce((s, p) => s + Number(p.amount ?? 0), 0);
    return {
      pendingSuppliers: pSup,
      pendingPurchases: pPur,
      totalSuppliers: sup.length,
      pendingValue,
    };
  }, [suppliersData, purchasesData]);

  if (aLoad) {
    return (
      <AdminShell>
        <div className="mx-auto max-w-5xl px-4 py-10 text-sm text-muted-foreground">Načítám…</div>
      </AdminShell>
    );
  }

  if (!isAdmin) {
    return <UserDashboard modules={(access?.modules ?? []) as string[]} />;
  }

  const activeClaims = (claims ?? []).filter(
    (c) => c.status !== "done" && c.status !== "closed",
  ).length;
  const unpaidVat = (claims ?? []).filter(
    (c) => !c.vat_paid && c.status !== "done" && c.status !== "closed",
  ).length;
  const totalClaims = claims?.length ?? 0;

  const vyk = vykupy ?? [];
  const aktivniVykupy = vyk.filter((v) => v.stav !== "Prodáno" && v.stav !== "Zamítnuto").length;
  const prodano = vyk.filter((v) => v.stav === "Prodáno");
  const totalMarze = prodano.reduce((s, v) => s + (marze(v) ?? 0), 0);
  const obrat = prodano.reduce((s, v) => s + (v.prodano_za ?? 0), 0);

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl p-4 md:p-8">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Vedení společnosti
            </p>
            <h1 className="mt-1 truncate text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">
              Přehled všech modulů
            </h1>
          </div>
          <div className="hidden text-sm font-medium text-muted-foreground sm:flex sm:items-center sm:gap-2">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-success" />
            Aktualizováno: Právě teď
          </div>
        </header>

        <StorageUsageCard />


        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            to="/vykupy"
            className="inline-flex items-center gap-2 rounded-xl bg-success px-4 py-2 text-sm font-semibold text-white shadow-card transition hover:bg-success"
          >
            <Plus className="h-4 w-4" /> Nový výkup
          </Link>
          <Link
            to="/ukoly"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white shadow-card transition hover:bg-primary"
          >
            <CheckSquare className="h-4 w-4" /> Nový úkol
          </Link>
          <Link
            to="/zavady"
            className="inline-flex items-center gap-2 rounded-xl bg-destructive px-4 py-2 text-sm font-semibold text-white shadow-card transition hover:bg-destructive"
          >
            <ClipboardList className="h-4 w-4" /> Hlášení závady
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Pojistné události */}
          <div className="flex flex-col space-y-4 md:col-span-4">
            <SectionHeader stripe="bg-primary" title="Pojistné události" to="/admin" />
            <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-card">
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-muted-foreground">Aktivní zakázky</p>
                  <p className="mt-1 text-4xl font-bold tabular-nums text-foreground">
                    {activeClaims}
                  </p>
                </div>
                <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                  <FolderOpen className="h-6 w-6" />
                </div>
              </div>

              <Link
                to="/admin"
                className={cn(
                  "block rounded-xl border p-4 transition-colors",
                  unpaidVat > 0
                    ? "border-destructive/30 bg-destructive/10 hover:bg-destructive/10/60"
                    : "border-success/30 bg-success/10 hover:bg-success/10/60",
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-xs font-bold uppercase tracking-wide",
                        unpaidVat > 0 ? "text-destructive" : "text-success",
                      )}
                    >
                      Neuhrazené DPH
                    </p>
                    <p
                      className={cn(
                        "text-2xl font-bold tabular-nums",
                        unpaidVat > 0 ? "text-destructive" : "text-success",
                      )}
                    >
                      {unpaidVat}
                    </p>
                  </div>
                  <div
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full",
                      unpaidVat > 0
                        ? "animate-pulse bg-destructive/10 text-destructive"
                        : "bg-success/10 text-success",
                    )}
                  >
                    <AlertCircle className="h-5 w-5" />
                  </div>
                </div>
              </Link>

              <div className="flex justify-between border-t border-border/60 pt-2">
                <span className="text-xs text-muted-foreground">Celkový počet zakázek</span>
                <span className="text-xs font-bold tabular-nums text-foreground/80">{totalClaims}</span>
              </div>
            </div>
          </div>

          {/* Ojeté vozy */}
          <div className="flex flex-col space-y-4 md:col-span-8">
            <SectionHeader stripe="bg-success" title="Ojeté vozy" to="/vykupy" />

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <MiniStat label="Aktivní výkupy" value={aktivniVykupy} />
              <MiniStat label="Prodáno celkem" value={prodano.length} />
              <MiniStat label="Obrat" value={formatKc(obrat)} />
              <MiniStat
                label="Marže"
                value={formatKc(totalMarze)}
                valueClassName={totalMarze >= 0 ? "text-success" : "text-destructive"}
              />
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
              <div className="pointer-events-none absolute right-2 top-2 opacity-5">
                <Trophy className="h-20 w-20" />
              </div>
              <h3 className="mb-4 text-sm font-bold text-foreground/80">
                Výtěžnost podle cenaře (interní nacenění)
              </h3>
              <PricerLeaderboard rows={prodano} employees={employees ?? []} />
            </div>
          </div>

          {/* Docházka */}
          <div className="flex flex-col space-y-4 md:col-span-8">
            <SectionHeader stripe="bg-warning" title="Docházka & personálie" to="/dochazka" />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-5 shadow-card lg:col-span-2">
                <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Odpracováno tento měsíc
                    </p>
                    <p className="text-4xl font-black tabular-nums text-foreground">
                      {dochStats.totalHours.toFixed(1)}
                      <span className="ml-1 text-lg font-medium text-muted-foreground">h</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="mb-1 text-[11px] font-bold uppercase text-warning-foreground">
                      DPP limit (300 h/rok)
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {dppWarnings.length === 0
                        ? "Bez upozornění"
                        : `${dppWarnings.length} ${dppWarnings.length === 1 ? "zaměstnanec" : "zaměstnanců"} blízko limitu`}
                    </p>
                  </div>
                </div>

                {dppWarnings.length > 0 && (
                  <div className="mb-6 space-y-2">
                    {dppWarnings.map((w) => {
                      const pct = Math.min(100, (w.hours / 300) * 100);
                      return (
                        <div key={w.id}>
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-semibold text-foreground/80">{w.name}</span>
                            <span
                              className={cn(
                                "font-mono text-xs font-semibold tabular-nums",
                                w.over ? "text-destructive" : "text-warning-foreground",
                              )}
                            >
                              {w.hours.toFixed(1)} / 300 h{w.over ? " · překročeno" : ""}
                            </span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className={cn(
                                "h-full rounded-full",
                                w.over ? "bg-destructive" : "bg-warning",
                              )}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase text-muted-foreground">
                  <Trophy className="h-3 w-3" /> Top 5 hodin · tento měsíc
                </h4>
                {dochStats.top.length === 0 ? (
                  <p className="rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">
                    Zatím žádné záznamy.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {dochStats.top.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-xl bg-muted/60 p-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {initials(r.name)}
                          </div>
                          <span className="truncate text-sm font-semibold text-foreground/80">
                            {r.name}
                          </span>
                        </div>
                        <span className="shrink-0 text-sm font-bold tabular-nums text-foreground">
                          {r.hours.toFixed(1)} h
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <SideStat
                  label="V práci"
                  value={dochStats.inWork}
                  icon={<LogIn className="h-6 w-6" />}
                  tint="bg-success/10 text-success"
                />
                <SideStat
                  label="Čekající absence"
                  value={dochStats.pendingAbs}
                  icon={<PalmtreeIcon className="h-6 w-6" />}
                  tint="bg-warning/10 text-warning-foreground"
                />
                <SideStat
                  label="Aktivní zaměstnanci"
                  value={dochStats.activeEmps}
                  icon={<Timer className="h-6 w-6" />}
                  tint="bg-primary/10 text-primary"
                />
              </div>
            </div>
          </div>

          {/* Závady */}
          <div className="flex flex-col space-y-4 md:col-span-4">
            <SectionHeader stripe="bg-destructive" title="Závady" to="/zavady" />

            <div className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-card">
              <div className="flex items-center gap-4">
                <div className="flex-1 rounded-xl border border-border/60 bg-muted/60 p-3">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground">Otevřené</p>
                  <p className="text-xl font-bold tabular-nums text-foreground">
                    {defectStats.open}
                  </p>
                </div>
                <div className="flex-1 rounded-xl border border-success/30 bg-success/10 p-3">
                  <p className="text-[10px] font-bold uppercase text-success">Vyřešené</p>
                  <p className="text-xl font-bold tabular-nums text-success">
                    {defectStats.resolved}
                  </p>
                </div>
              </div>

              <div
                className={cn(
                  "relative flex items-center justify-between overflow-hidden rounded-xl p-4 text-white",
                  defectStats.critical > 0 ? "bg-destructive" : "bg-sidebar",
                )}
              >
                <div className="relative z-10">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                    Kritické závady
                  </p>
                  <p className="text-3xl font-black tabular-nums">{defectStats.critical}</p>
                </div>
                <FileWarning
                  className={cn(
                    "absolute -bottom-2 -right-2 h-16 w-16",
                    defectStats.critical > 0 ? "text-white opacity-20" : "text-destructive opacity-20",
                  )}
                />
              </div>
              <p className="text-center text-[10px] font-medium italic text-muted-foreground">
                {defectStats.critical > 0
                  ? "Vyžadují okamžitou pozornost."
                  : "Aktuálně nejsou hlášeny žádné kritické závady."}
              </p>
            </div>
          </div>

          {/* Obchodní případy */}
          <div className="flex flex-col space-y-4 md:col-span-4">
            <SectionHeader stripe="bg-indigo-600" title="Obchodní případy" to="/deals" />
            <div className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-card">
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-muted-foreground">Aktivní pipeline</p>
                  <p className="mt-1 text-3xl font-bold tabular-nums text-foreground">
                    {formatKc(dealStats.pipeline)}
                  </p>
                </div>
                <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                  <Briefcase className="h-6 w-6" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {(["lead", "offer", "won"] as const).map((s) => {
                  const st = dealStats.byStage.get(s) ?? { count: 0, value: 0 };
                  return (
                    <div key={s} className="rounded-xl border border-border/60 bg-muted/60 p-2">
                      <p className="text-[10px] font-bold uppercase text-muted-foreground">
                        {DEAL_STAGE_LABEL[s]}
                      </p>
                      <p className="text-lg font-bold tabular-nums text-foreground">{st.count}</p>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between border-t border-border/60 pt-2">
                <span className="text-xs text-muted-foreground">Vyhráno · obrat</span>
                <span className="text-xs font-bold tabular-nums text-success">
                  {dealStats.wonCount} · {formatKc(dealStats.won)}
                </span>
              </div>
            </div>
          </div>

          {/* Kniha jízd */}
          <div className="flex flex-col space-y-4 md:col-span-4">
            <SectionHeader stripe="bg-teal-600" title="Kniha jízd" to="/logbook" />
            <div className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-card">
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-muted-foreground">Najeto tento měsíc</p>
                  <p className="mt-1 text-3xl font-bold tabular-nums text-foreground">
                    {logbookStats.km.toFixed(0)}
                    <span className="ml-1 text-base font-medium text-muted-foreground">km</span>
                  </p>
                </div>
                <div className="rounded-xl bg-teal-50 p-2.5 text-teal-600">
                  <BookOpen className="h-6 w-6" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-border/60 bg-muted/60 p-2.5">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1">
                    <Fuel className="h-3 w-3" /> Tankování
                  </p>
                  <p className="text-lg font-bold tabular-nums text-foreground">
                    {logbookStats.liters.toFixed(1)} l
                  </p>
                  <p className="text-[11px] tabular-nums text-muted-foreground">
                    {formatKc(logbookStats.cost)}
                  </p>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/60 p-2.5">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1">
                    <CarIcon className="h-3 w-3" /> Vozidla
                  </p>
                  <p className="text-lg font-bold tabular-nums text-foreground">
                    {logbookStats.vehiclesActive}
                  </p>
                  <p className="text-[11px] tabular-nums text-muted-foreground">
                    z {logbookStats.vehiclesTotal} aktivních
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Schvalování */}
          <div className="flex flex-col space-y-4 md:col-span-4">
            <SectionHeader stripe="bg-purple-600" title="Schvalování" to="/approvals" />
            <div className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-card">
              <Link
                to="/approvals"
                className={cn(
                  "block rounded-xl border p-4 transition-colors",
                  approvalsStats.pendingPurchases + approvalsStats.pendingSuppliers > 0
                    ? "border-purple-100 bg-purple-50 hover:bg-purple-100/60"
                    : "border-success/30 bg-success/10 hover:bg-success/10/60",
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-xs font-bold uppercase tracking-wide",
                        approvalsStats.pendingPurchases + approvalsStats.pendingSuppliers > 0
                          ? "text-purple-700"
                          : "text-success",
                      )}
                    >
                      Čeká na schválení
                    </p>
                    <p
                      className={cn(
                        "text-3xl font-bold tabular-nums",
                        approvalsStats.pendingPurchases + approvalsStats.pendingSuppliers > 0
                          ? "text-purple-800"
                          : "text-success",
                      )}
                    >
                      {approvalsStats.pendingPurchases + approvalsStats.pendingSuppliers}
                    </p>
                  </div>
                  <div
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full",
                      approvalsStats.pendingPurchases + approvalsStats.pendingSuppliers > 0
                        ? "bg-purple-100 text-purple-600"
                        : "bg-success/10 text-success",
                    )}
                  >
                    <CheckSquare className="h-5 w-5" />
                  </div>
                </div>
              </Link>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl border border-border/60 bg-muted/60 p-2">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground">Dodavatelé</p>
                  <p className="text-lg font-bold tabular-nums text-foreground">
                    {approvalsStats.pendingSuppliers}
                  </p>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/60 p-2">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground">Nákupy</p>
                  <p className="text-lg font-bold tabular-nums text-foreground">
                    {approvalsStats.pendingPurchases}
                  </p>
                </div>
              </div>
              <div className="flex justify-between border-t border-border/60 pt-2">
                <span className="text-xs text-muted-foreground">Hodnota čekajících nákupů</span>
                <span className="text-xs font-bold tabular-nums text-foreground/80">
                  {formatKc(approvalsStats.pendingValue)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

function SectionHeader({ stripe, title, to }: { stripe: string; title: string; to: string }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
        <span className={cn("h-6 w-1.5 rounded-full", stripe)} />
        {title}
      </h2>
      <Link
        to={to}
        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary"
      >
        Otevřít modul <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

function MiniStat({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: number | string;
  valueClassName?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
      <p className="text-[11px] font-bold uppercase text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-2xl font-bold tabular-nums text-foreground", valueClassName)}>
        {value}
      </p>
    </div>
  );
}

function SideStat({
  label,
  value,
  icon,
  tint,
}: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  tint: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-border bg-card p-4 shadow-card">
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold tabular-nums text-foreground">{value}</p>
      </div>
      <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", tint)}>
        {icon}
      </div>
    </div>
  );
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

function PricerLeaderboard({
  rows,
  employees,
}: {
  rows: ReturnType<typeof Object>[] | any[];
  employees: { id: string; name: string }[];
}) {
  const byUser = new Map<string, { name: string; deals: number; marze: number; obrat: number }>();
  for (const v of rows) {
    const uid: string | null = v.internal_priced_by_user_id ?? null;
    if (!uid) continue;
    const name = employees.find((e) => e.id === uid)?.name ?? "Neznámý";
    const m = marze(v) ?? 0;
    const cur = byUser.get(uid) ?? { name, deals: 0, marze: 0, obrat: 0 };
    cur.deals += 1;
    cur.marze += m;
    cur.obrat += v.prodano_za ?? 0;
    byUser.set(uid, cur);
  }
  const list = [...byUser.values()].sort((a, b) => b.marze - a.marze);
  if (list.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-6 text-muted-foreground">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted/60">
          <Trophy className="h-6 w-6 text-muted-foreground/60" />
        </div>
        <p className="text-sm">Žádný prodaný výkup zatím nemá interní nacenění.</p>
      </div>
    );
  }
  return (
    <div className="divide-y divide-slate-100">
      {list.map((r) => (
        <div key={r.name} className="flex items-center justify-between py-2.5 text-sm">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-success/10 text-xs font-bold text-success">
              {initials(r.name)}
            </div>
            <span className="truncate font-semibold text-foreground/80">{r.name}</span>
          </div>
          <span className="flex shrink-0 items-center gap-4 tabular-nums text-muted-foreground">
            <span>{r.deals} obchodů</span>
            <span className="hidden sm:inline">obrat {formatKc(r.obrat)}</span>
            <span
              className={cn("font-semibold", r.marze >= 0 ? "text-success" : "text-destructive")}
            >
              {formatKc(r.marze)}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

// ============================================================
//  USER DASHBOARD (non super-admin)
// ============================================================

import { listTasks } from "@/lib/tasks.functions";

const MODULE_META: Record<
  string,
  { label: string; to: string; description: string; color: string; icon: any }
> = {
  claims: {
    label: "Pojistné zakázky",
    to: "/admin",
    description: "Spravujte pojistné události.",
    color: "bg-primary",
    icon: FolderOpen,
  },
  vykupy: {
    label: "Ojeté vozy",
    to: "/vykupy",
    description: "Výkupy a prodeje vozidel.",
    color: "bg-success",
    icon: CarIcon,
  },
  vykupy_external: {
    label: "Ojeté vozy – externí",
    to: "/vykupy",
    description: "Externí nacenění výkupů.",
    color: "bg-success",
    icon: CarIcon,
  },
  dochazka: {
    label: "Docházka",
    to: "/dochazka",
    description: "Vaše příchody, odchody a dovolené.",
    color: "bg-warning",
    icon: Timer,
  },
  defects: {
    label: "Závady",
    to: "/zavady",
    description: "Hlášení a řešení závad.",
    color: "bg-destructive",
    icon: AlertTriangle,
  },
  deals: {
    label: "Obchodní případy",
    to: "/deals",
    description: "Příležitosti a obchody.",
    color: "bg-indigo-500",
    icon: Briefcase,
  },
  logbook: {
    label: "Kniha jízd",
    to: "/logbook",
    description: "Záznamy o jízdách a tankování.",
    color: "bg-cyan-500",
    icon: BookOpen,
  },
  tasks: {
    label: "Úkoly",
    to: "/ukoly",
    description: "Vaše úkoly a deadliny.",
    color: "bg-violet-500",
    icon: CheckSquare,
  },
  approvals: {
    label: "Schvalování",
    to: "/approvals",
    description: "Vaše žádosti a nákupy.",
    color: "bg-primary",
    icon: ClipboardList,
  },
  users: {
    label: "Uživatelé",
    to: "/admin/users",
    description: "Správa uživatelů.",
    color: "bg-muted-foreground",
    icon: Trophy,
  },
  dashboard: {
    label: "Dashboard",
    to: "/dashboard",
    description: "Přehled.",
    color: "bg-muted-foreground",
    icon: FolderOpen,
  },
};

function UserDashboard({ modules }: { modules: string[] }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string>("");
  const [fullName, setFullName] = useState<string>("");

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const u = data.user;
      if (!u) return;
      setUserId(u.id);
      setEmail(u.email ?? "");
      const { data: prof } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", u.id)
        .maybeSingle();
      setFullName(prof?.full_name ?? "");
    });
  }, []);

  const visible = useMemo(
    () => modules.filter((m) => m !== "dashboard" && m !== "users" && MODULE_META[m]),
    [modules],
  );

  // ----- per-module quick stats -----
  const fetchTasks = useServerFn(listTasks);
  const { data: tasksData } = useQuery({
    queryKey: ["user-dash", "tasks"],
    queryFn: () => fetchTasks(),
    enabled: modules.includes("tasks"),
  });

  const fetchDochRec = useServerFn(listDochazkaRecords);
  const fetchDochAbs = useServerFn(listDochazkaAbsences);
  const today = new Date().toISOString().slice(0, 10);
  const monthFrom = today.slice(0, 7) + "-01";
  const { data: dochRecs } = useQuery({
    queryKey: ["user-dash", "doch", "recs", monthFrom],
    queryFn: () => fetchDochRec({ data: { from: monthFrom, mine: true } }),
    enabled: modules.includes("dochazka"),
  });
  const { data: dochAbs } = useQuery({
    queryKey: ["user-dash", "doch", "abs"],
    queryFn: () => fetchDochAbs({ data: { mine: true } }),
    enabled: modules.includes("dochazka"),
  });

  const fetchPurchases = useServerFn(listPurchases);
  const { data: myPurchases } = useQuery({
    queryKey: ["user-dash", "purchases"],
    queryFn: () => fetchPurchases({}),
    enabled: modules.includes("approvals"),
  });

  const myTaskStats = useMemo(() => {
    const rows = ((tasksData as any)?.rows ?? []) as any[];
    const mine = rows.filter((t) => t.assignee_id === userId);
    const open = mine.filter((t) => t.status !== "done").length;
    const inProgress = mine.filter((t) => t.status === "in_progress").length;
    const overdue = mine.filter(
      (t) => t.status !== "done" && t.due_date && t.due_date < today,
    ).length;
    return { total: mine.length, open, inProgress, overdue };
  }, [tasksData, userId, today]);

  const myDochStats = useMemo(() => {
    const recs = (dochRecs ?? []) as any[];
    const hours = recs.reduce((s, r) => s + Number(r.hours_worked ?? 0), 0);
    const todayRec = recs.find((r) => r.date === today);
    const inWork = !!todayRec && !todayRec.check_out;
    const pendingAbs = ((dochAbs ?? []) as any[]).filter((a) => a.status === "pending").length;
    return { hours, inWork, pendingAbs };
  }, [dochRecs, dochAbs, today]);

  const myApprovalStats = useMemo(() => {
    const rows = ((myPurchases ?? []) as any[]).filter((p) => p.requested_by === userId);
    return {
      total: rows.length,
      pending: rows.filter((p) => p.status === "pending").length,
      approved: rows.filter((p) => p.status === "approved").length,
    };
  }, [myPurchases, userId]);

  return (
    <AdminShell>
      <div className="mx-auto max-w-5xl p-4 md:p-8">
        <header>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Vítejte zpět</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">
            {fullName || email || "Můj přehled"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{email}</p>
        </header>

        {visible.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground shadow-card">
            Zatím nemáte přidělený žádný modul. Obraťte se na administrátora.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((key) => {
              const meta = MODULE_META[key];
              const Icon = meta.icon;
              let stats: React.ReactNode = null;
              if (key === "tasks") {
                stats = (
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <UserStat label="Otevřené" value={myTaskStats.open} />
                    <UserStat label="Probíhá" value={myTaskStats.inProgress} />
                    <UserStat
                      label="Po termínu"
                      value={myTaskStats.overdue}
                      valueClassName={myTaskStats.overdue > 0 ? "text-destructive" : ""}
                    />
                  </div>
                );
              } else if (key === "dochazka") {
                stats = (
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <UserStat label="Hodin / měsíc" value={myDochStats.hours.toFixed(1)} />
                    <UserStat
                      label="V práci"
                      value={myDochStats.inWork ? "Ano" : "Ne"}
                      valueClassName={myDochStats.inWork ? "text-success" : "text-muted-foreground"}
                    />
                    <UserStat
                      label="Žádosti"
                      value={myDochStats.pendingAbs}
                      valueClassName={myDochStats.pendingAbs > 0 ? "text-warning-foreground" : ""}
                    />
                  </div>
                );
              } else if (key === "approvals") {
                stats = (
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <UserStat
                      label="Čeká"
                      value={myApprovalStats.pending}
                      valueClassName={myApprovalStats.pending > 0 ? "text-warning-foreground" : ""}
                    />
                    <UserStat label="Schváleno" value={myApprovalStats.approved} />
                    <UserStat label="Celkem" value={myApprovalStats.total} />
                  </div>
                );
              }
              return (
                <Link
                  key={key}
                  to={meta.to}
                  className="group flex flex-col rounded-2xl border border-border bg-card p-5 shadow-card transition hover:border-input hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-foreground">{meta.label}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">{meta.description}</p>
                    </div>
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white",
                        meta.color,
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  {stats && <div className="mt-4 border-t border-border/60 pt-4">{stats}</div>}
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground transition group-hover:text-foreground">
                    Otevřít <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}

function UserStat({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: React.ReactNode;
  valueClassName?: string;
}) {
  return (
    <div>
      <div className={cn("text-lg font-bold tabular-nums text-foreground", valueClassName)}>
        {value}
      </div>
      <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
    </div>
  );
}
