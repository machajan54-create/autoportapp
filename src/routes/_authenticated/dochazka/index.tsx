import { ADMIN_REFETCH_INTERVAL_MS } from "@/lib/polling";
import { createFileRoute, Link } from "@tanstack/react-router";
import { safeCsvCell } from "@/lib/csv-safety";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/AdminShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Clock,
  Plus,
  Pencil,
  Download,
  Check,
  X,
  BellOff,
  BellRing,
  ExternalLink,
  Users as UsersIcon,
  CalendarClock,
  BarChart3,
  PalmtreeIcon,
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Send,
  ShieldCheck,
  AlertTriangle,
  FileSpreadsheet,
  Sparkles,
} from "lucide-react";
import {
  listEmployees,
  upsertEmployee,
  listShifts,
  upsertShift,
  listRecords,
  upsertRecord,
  listAbsences,
  upsertAbsence,
  resolveAbsence,
  listNotifications,
  getMyDochazkaAccess,
  markNotificationRead,
  markAllNotificationsRead,
  getDochazkaSettings,
  updateDochazkaSettings,
  getMonthCalendar,
  listResolvers,
  submitRecord,
  decideRecord,
  bulkDecideRecords,
  requestRecord,
  autoFillMonth,
  listEmployeeReports,
  getEmployeeReportUrl,
} from "@/lib/dochazka.functions";
import { getMyAccess } from "@/lib/claims.functions";
import { RequestDeleteButton } from "@/components/RequestDeleteButton";
import {
  ABSENCE_TYPES,
  ABSENCE_TYPE_LABEL,
  SHIFT_COLORS,
  AVATAR_COLORS,
  avatarClasses,
  shiftClasses,
  initials,
  formatTime,
  formatDate,
  formatHours,
  todayISODate,
  expectedHoursWorked,
  canDecideAttendance,
} from "@/lib/dochazka";

import { cn } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  ResponsiveContainer,
} from "recharts";

export const Route = createFileRoute("/_authenticated/dochazka/")({
  head: () => ({
    meta: [
      { title: "Docházka | Autoport APP" },
      { name: "description", content: "Evidence docházky, absencí a pracovní doby týmu Autoport." },
      { property: "og:title", content: "Docházka | Autoport APP" },
      { property: "og:description", content: "Evidence docházky, absencí a pracovní doby týmu Autoport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DochazkaPage,
});

/** Rozsah přístupu k docházce (vedoucí vidí a schvaluje svůj tým). */
function useDochazkaAccess() {
  const fetchScope = useServerFn(getMyDochazkaAccess);
  return useQuery({ queryKey: ["dochazka", "access"], queryFn: () => fetchScope({}) }).data;
}

function DochazkaPage() {
  // Realtime: refetch when terminal/admin activity changes data
  const qc = useQueryClient();
  const fetchAccess = useServerFn(getMyAccess);
  const { data: access } = useQuery({ queryKey: ["my-access"], queryFn: () => fetchAccess({}) });
  const isAdmin = !!access?.isAdmin;
  const team = useDochazkaAccess();
  useEffect(() => {
    const ch = supabase
      .channel("dochazka-admin")
      .on("postgres_changes", { event: "*", schema: "public", table: "attendance_records" }, () => {
        qc.invalidateQueries({ queryKey: ["dochazka"] });
      })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "attendance_absences" },
        () => {
          qc.invalidateQueries({ queryKey: ["dochazka"] });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "attendance_notifications" },
        () => {
          qc.invalidateQueries({ queryKey: ["dochazka", "notifications"] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc]);

  return (
    <AdminShell requireModule={["dochazka" as any]}>
      <div className="mx-auto max-w-7xl px-4 py-6 md:py-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Divize Provoz
        </p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight md:text-3xl">
            <Clock className="h-7 w-7 text-primary" />
            Docházka
          </h1>
          <Button asChild variant="outline">
            <Link to="/terminal" target="_blank">
              <ExternalLink className="mr-2 h-4 w-4" /> Otevřít terminál (kiosk)
            </Link>
          </Button>
        </div>

        {isAdmin ? (
          <Tabs defaultValue="stats" className="mt-6">
            <div className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
              <TabsList className="inline-flex h-auto w-max flex-nowrap gap-1 lg:grid lg:w-full lg:grid-cols-11">
                <TabsTrigger value="stats" className="whitespace-nowrap">
                  <BarChart3 className="mr-1 h-4 w-4" />
                  Statistiky
                </TabsTrigger>
                <TabsTrigger value="calendar" className="whitespace-nowrap">
                  <CalendarDays className="mr-1 h-4 w-4" />
                  Kalendář
                </TabsTrigger>
                <TabsTrigger value="employees" className="whitespace-nowrap">
                  <UsersIcon className="mr-1 h-4 w-4" />
                  Zaměstnanci
                </TabsTrigger>
                <TabsTrigger value="shifts" className="whitespace-nowrap">
                  <CalendarClock className="mr-1 h-4 w-4" />
                  Směny
                </TabsTrigger>
                <TabsTrigger value="records" className="whitespace-nowrap">
                  Záznamy
                </TabsTrigger>
                <TabsTrigger value="absences" className="whitespace-nowrap">
                  <PalmtreeIcon className="mr-1 h-4 w-4" />
                  Absence
                </TabsTrigger>
                <TabsTrigger value="alerts" className="whitespace-nowrap">
                  <Bell className="mr-1 h-4 w-4" />
                  Upozornění
                </TabsTrigger>
                <TabsTrigger value="export" className="whitespace-nowrap">
                  <Download className="mr-1 h-4 w-4" />
                  Export
                </TabsTrigger>
                <TabsTrigger value="generate" className="whitespace-nowrap">
                  <Sparkles className="mr-1 h-4 w-4" />
                  Generování
                </TabsTrigger>
                <TabsTrigger value="generate-dpp" className="whitespace-nowrap">
                  <Sparkles className="mr-1 h-4 w-4" />
                  DPP generování
                </TabsTrigger>
                <TabsTrigger value="files" className="whitespace-nowrap">
                  <FileSpreadsheet className="mr-1 h-4 w-4" />
                  Soubory
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="stats">
              <StatsTab />
            </TabsContent>
            <TabsContent value="calendar">
              <CalendarTab />
            </TabsContent>
            <TabsContent value="employees">
              <EmployeesTab />
            </TabsContent>
            <TabsContent value="shifts">
              <ShiftsTab />
            </TabsContent>
            <TabsContent value="records">
              <RecordsTab />
            </TabsContent>
            <TabsContent value="absences">
              <AbsencesTab />
            </TabsContent>
            <TabsContent value="alerts">
              <AlertsTab />
            </TabsContent>
            <TabsContent value="export">
              <ExportTab />
            </TabsContent>
            <TabsContent value="generate">
              <GenerateTab />
            </TabsContent>
            <TabsContent value="generate-dpp">
              <GenerateDppTab />
            </TabsContent>
            <TabsContent value="files">
              <FilesTab />
            </TabsContent>
          </Tabs>
        ) : (
          <Tabs defaultValue="records" className="mt-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="records">
                {team?.canApproveTeam ? "Docházka týmu" : "Moje docházka"}
              </TabsTrigger>
              <TabsTrigger value="absences">
                <PalmtreeIcon className="mr-1 h-4 w-4" />
                Absence
              </TabsTrigger>
            </TabsList>
            <TabsContent value="records">
              <RecordsTab />
            </TabsContent>
            <TabsContent value="absences">
              <AbsencesTab />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AdminShell>
  );
}

// ============= Stats =============
function StatsTab() {
  const fetchEmp = useServerFn(listEmployees);
  const fetchRec = useServerFn(listRecords);
  const fetchAbs = useServerFn(listAbsences);
  const { data: employees } = useQuery({
    queryKey: ["dochazka", "employees"],
    queryFn: () => fetchEmp({}),
  });
  const { data: records } = useQuery({
    queryKey: ["dochazka", "records"],
    queryFn: () => fetchRec({}),
    refetchInterval: ADMIN_REFETCH_INTERVAL_MS,
    refetchOnWindowFocus: true,
  });
  const { data: absences } = useQuery({
    queryKey: ["dochazka", "absences"],
    queryFn: () => fetchAbs({}),
  });

  const today = todayISODate();
  const monthPrefix = today.slice(0, 7);
  const [chartEmpId, setChartEmpId] = useState<string>("");
  const [chartMonth, setChartMonth] = useState<string>(monthPrefix);

  const stats = useMemo(() => {
    const recs = records ?? [];
    const monthly = recs.filter((r) => r.date.startsWith(monthPrefix));
    const totalHours = monthly.reduce((sum, r) => sum + Number(r.hours_worked ?? 0), 0);
    // Akceptuj záznamy s dnešním datem v lokální i UTC podobě (terminál ukládá UTC datum).
    const utcToday = new Date().toISOString().slice(0, 10);
    const isToday = (d: string) => d === today || d === utcToday;
    const openToday = recs.filter((r) => isToday(r.date) && !r.check_out);
    const closedToday = recs.filter((r) => isToday(r.date) && r.check_out);
    const pendingAbs = (absences ?? []).filter((a) => a.status === "pending").length;
    const hoursByEmp = new Map<string, number>();
    monthly.forEach((r) => {
      hoursByEmp.set(
        r.employee_id,
        (hoursByEmp.get(r.employee_id) ?? 0) + Number(r.hours_worked ?? 0),
      );
    });
    const ranking = Array.from(hoursByEmp.entries())
      .map(([id, hours]) => {
        const emp = employees?.find((e) => e.id === id);
        return { id, name: emp?.name ?? "Neznámý", hours };
      })
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 10);
    const presentList = openToday
      .map((r) => {
        const emp = employees?.find((e) => e.id === r.employee_id);
        return { id: r.id, name: emp?.name ?? "Neznámý", check_in: r.check_in };
      })
      .sort((a, b) => new Date(a.check_in).getTime() - new Date(b.check_in).getTime());

    // Per-employee breakdown: dnes / týden / měsíc / rok
    const yearPrefix = today.slice(0, 4);
    // Pondělí tohoto týdne (ISO: pondělí = 1)
    const d = new Date(today + "T00:00:00");
    const day = (d.getDay() + 6) % 7; // 0=Po ... 6=Ne
    const monday = new Date(d);
    monday.setDate(d.getDate() - day);
    const weekStart = monday.toISOString().slice(0, 10);

    const perEmployee = (employees ?? [])
      .filter((e: any) => e.active)
      .map((e: any) => {
        const empRecs = recs.filter((r) => r.employee_id === e.id);
        const sum = (arr: typeof empRecs) =>
          arr.reduce((s, r) => s + Number(r.hours_worked ?? 0), 0);
        const todayH = sum(empRecs.filter((r) => isToday(r.date)));
        const weekH = sum(empRecs.filter((r) => r.date >= weekStart));
        const monthH = sum(empRecs.filter((r) => r.date.startsWith(monthPrefix)));
        const yearH = sum(empRecs.filter((r) => r.date.startsWith(yearPrefix)));
        const shiftsMonth = empRecs.filter(
          (r) => r.date.startsWith(monthPrefix) && r.check_out,
        ).length;
        return {
          id: e.id,
          name: e.name,
          avatar_color: e.avatar_color,
          employment_types: e.employment_types ?? [],
          todayH,
          weekH,
          monthH,
          yearH,
          shiftsMonth,
        };
      })
      .sort((a, b) => b.monthH - a.monthH);

    return {
      totalHours,
      openToday: openToday.length,
      closedToday: closedToday.length,
      pendingAbs,
      ranking,
      presentList,
      perEmployee,
    };
  }, [records, employees, absences, monthPrefix, today]);

  return (
    <div className="mt-4 space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Aktuálně v práci" value={stats.openToday} accent="text-success" />
        <StatCard label="Dokončeno dnes" value={stats.closedToday} accent="text-primary" />
        <StatCard
          label="Odpracováno (měsíc)"
          value={`${stats.totalHours.toFixed(1)} h`}
          accent="text-purple-600"
        />
        <StatCard label="Čekající absence" value={stats.pendingAbs} accent="text-warning-foreground" />
      </div>
      <Card className="p-4">
        <h3 className="text-sm font-semibold">Kdo je právě v práci</h3>
        {stats.presentList.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Nikdo není aktuálně přihlášen.</p>
        ) : (
          <ul className="mt-3 divide-y">
            {stats.presentList.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2 text-sm">
                <span className="font-medium">{p.name}</span>
                <span className="font-mono tabular-nums text-muted-foreground">
                  od {formatTime(p.check_in)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className="p-4">
        <h3 className="text-sm font-semibold">
          Top 10 zaměstnanců — odpracované hodiny ({monthPrefix})
        </h3>
        {stats.ranking.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Zatím žádné záznamy v aktuálním měsíci.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {stats.ranking.map((r, i) => (
              <div key={r.id} className="flex items-center gap-3">
                <span className="w-6 text-right text-xs text-muted-foreground">{i + 1}.</span>
                <span className="flex-1 truncate text-sm font-medium">{r.name}</span>
                <div className="h-2 w-32 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-primary"
                    style={{
                      width: `${Math.min(100, (r.hours / Math.max(...stats.ranking.map((x) => x.hours))) * 100)}%`,
                    }}
                  />
                </div>
                <span className="w-20 text-right font-mono text-sm tabular-nums">
                  {r.hours.toFixed(1)} h
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Odpracované hodiny podle zaměstnance</h3>
          <span className="text-xs text-muted-foreground">
            Dnes · Týden · Měsíc ({monthPrefix}) · Rok
          </span>
        </div>
        {stats.perEmployee.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Žádní aktivní zaměstnanci.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Zaměstnanec</TableHead>
                  <TableHead>Úvazek</TableHead>
                  <TableHead className="text-right">Dnes</TableHead>
                  <TableHead className="text-right">Týden</TableHead>
                  <TableHead className="text-right">Měsíc</TableHead>
                  <TableHead className="text-right">Směn (měs.)</TableHead>
                  <TableHead className="text-right">Rok</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.perEmployee.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "inline-flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold",
                            avatarClasses(e.avatar_color),
                          )}
                        >
                          {initials(e.name)}
                        </span>
                        <span className="font-medium">{e.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {e.employment_types.includes("HPP") && (
                          <Badge
                            variant="outline"
                            className="border-primary/30 bg-primary/10 text-primary"
                          >
                            HPP
                          </Badge>
                        )}
                        {e.employment_types.includes("DPP") && (
                          <Badge
                            variant="outline"
                            className="border-violet-300 bg-violet-50 text-violet-700"
                          >
                            DPP
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {e.todayH.toFixed(1)} h
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {e.weekH.toFixed(1)} h
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold tabular-nums">
                      {e.monthH.toFixed(1)} h
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {e.shiftsMonth}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                      {e.yearH.toFixed(1)} h
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
      <DailyHoursChart
        employees={employees ?? []}
        records={records ?? []}
        empId={chartEmpId}
        setEmpId={setChartEmpId}
        month={chartMonth}
        setMonth={setChartMonth}
      />
    </div>
  );
}

function DailyHoursChart({
  employees,
  records,
  empId,
  setEmpId,
  month,
  setMonth,
}: {
  employees: any[];
  records: any[];
  empId: string;
  setEmpId: (v: string) => void;
  month: string;
  setMonth: (v: string) => void;
}) {
  const active = useMemo(() => (employees ?? []).filter((e: any) => e.active), [employees]);
  const effectiveEmpId = empId || active[0]?.id || "";
  const selected = active.find((e: any) => e.id === effectiveEmpId);

  const { data, total, maxDay } = useMemo(() => {
    const [y, m] = month.split("-").map(Number);
    if (!y || !m) return { data: [], total: 0, maxDay: 0 };
    const daysInMonth = new Date(y, m, 0).getDate();
    const byDay = new Map<string, number>();
    for (const r of records) {
      if (r.employee_id !== effectiveEmpId) continue;
      if (!r.date?.startsWith(month)) continue;
      byDay.set(r.date, (byDay.get(r.date) ?? 0) + Number(r.hours_worked ?? 0));
    }
    const arr: { day: string; label: string; hodiny: number }[] = [];
    let total = 0;
    let maxDay = 0;
    const weekdays = ["Ne", "Po", "Út", "St", "Čt", "Pá", "So"];
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const h = Math.round((byDay.get(iso) ?? 0) * 100) / 100;
      total += h;
      if (h > maxDay) maxDay = h;
      const dow = new Date(iso + "T00:00:00").getDay();
      arr.push({ day: String(d), label: `${d}. ${weekdays[dow]}`, hodiny: h });
    }
    return { data: arr, total, maxDay };
  }, [records, effectiveEmpId, month]);

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">Odpracované hodiny po dnech</h3>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={effectiveEmpId} onValueChange={setEmpId}>
            <SelectTrigger className="h-9 w-[220px]">
              <SelectValue placeholder="Vyberte zaměstnance" />
            </SelectTrigger>
            <SelectContent>
              {active.map((e: any) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="h-9 w-[160px]"
          />
        </div>
      </div>
      {!effectiveEmpId ? (
        <p className="mt-3 text-sm text-muted-foreground">Vyberte zaměstnance.</p>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span>
              Zaměstnanec: <span className="font-medium text-foreground">{selected?.name}</span>
            </span>
            <span>
              Celkem:{" "}
              <span className="font-mono font-semibold text-foreground">{total.toFixed(1)} h</span>
            </span>
            <span>
              Max/den: <span className="font-mono text-foreground">{maxDay.toFixed(1)} h</span>
            </span>
          </div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} interval={0} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <RTooltip
                  formatter={(v: any) => [`${Number(v).toFixed(2)} h`, "Hodiny"]}
                  labelFormatter={(l, payload) => (payload?.[0]?.payload as any)?.label ?? l}
                />
                <Bar dataKey="hodiny" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </Card>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent: string;
}) {
  return (
    <Card className="p-4">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-2xl font-bold", accent)}>{value}</p>
    </Card>
  );
}

// ============= Employees =============
function EmployeesTab() {
  const qc = useQueryClient();
  const fetchEmp = useServerFn(listEmployees);
  const upsert = useServerFn(upsertEmployee);
  const fetchResolvers = useServerFn(listResolvers);
  const { data, isLoading } = useQuery({
    queryKey: ["dochazka", "employees"],
    queryFn: () => fetchEmp({}),
  });
  const { data: users } = useQuery({
    queryKey: ["dochazka", "users"],
    queryFn: () => fetchResolvers({}),
  });
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<any>(null);

  function openNew() {
    setEdit({
      name: "",
      role: "",
      pin: "",
      avatar_color: "slate",
      active: true,
      can_approve_absences: false,
      user_id: null,
      employment_types: ["HPP"],
    });
    setOpen(true);
  }
  function openEdit(emp: any) {
    setEdit({
      ...emp,
      pin: "",
      user_id: emp.user_id ?? null,
      employment_types: emp.employment_types?.length ? emp.employment_types : ["HPP"],
    });
    setOpen(true);
  }
  async function save() {
    try {
      await upsert({ data: edit });
      toast.success("Uloženo");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["dochazka", "employees"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Chyba");
    }
  }
  return (
    <div className="mt-4 space-y-3">
      <div className="flex justify-end">
        <Button onClick={openNew}>
          <Plus className="mr-1 h-4 w-4" /> Nový zaměstnanec
        </Button>
      </div>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead></TableHead>
              <TableHead>Jméno</TableHead>
              <TableHead>Pozice</TableHead>
              <TableHead>Úvazek</TableHead>
              <TableHead>PIN</TableHead>
              <TableHead>Schvaluje</TableHead>
              <TableHead>Aktivní</TableHead>
              <TableHead className="w-24"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground">
                  Načítám…
                </TableCell>
              </TableRow>
            ) : (data ?? []).length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground">
                  Žádní zaměstnanci.
                </TableCell>
              </TableRow>
            ) : (
              (data ?? []).map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <span
                      className={cn(
                        "inline-flex h-9 w-9 items-center justify-center rounded-full border font-semibold",
                        avatarClasses(e.avatar_color),
                      )}
                    >
                      {initials(e.name)}
                    </span>
                  </TableCell>
                  <TableCell className="font-medium">{e.name}</TableCell>
                  <TableCell className="text-muted-foreground">{e.role || "—"}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {((e as any).employment_types ?? []).includes("HPP") && (
                        <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
                          HPP
                        </Badge>
                      )}
                      {((e as any).employment_types ?? []).includes("DPP") && (
                        <Badge
                          variant="outline"
                          className="border-violet-300 bg-violet-50 text-violet-700"
                        >
                          DPP
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">••••</TableCell>
                  <TableCell>
                    {e.can_approve_absences ? (
                      <Check className="h-4 w-4 text-success" />
                    ) : (
                      <X className="h-4 w-4 text-muted-foreground" />
                    )}
                  </TableCell>
                  <TableCell>
                    {e.active ? (
                      <Badge variant="secondary" className="bg-success/10 text-success">
                        Aktivní
                      </Badge>
                    ) : (
                      <Badge variant="outline">Neaktivní</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(e)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <RequestDeleteButton
                        entityType="attendance_employees"
                        entityId={e.id}
                        entityLabel={e.name}
                        size="icon"
                        className="text-destructive"
                        title="Požádat o smazání zaměstnance"
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{edit?.id ? "Upravit zaměstnance" : "Nový zaměstnanec"}</DialogTitle>
          </DialogHeader>
          {edit && (
            <div className="space-y-3">
              <div className="grid gap-2">
                <Label>Jméno</Label>
                <Input
                  value={edit.name}
                  onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label>Pozice</Label>
                <Input
                  value={edit.role}
                  onChange={(e) => setEdit({ ...edit, role: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label>PIN (4–8 číslic)</Label>
                <Input
                  value={edit.pin}
                  onChange={(e) =>
                    setEdit({ ...edit, pin: e.target.value.replace(/\D/g, "").slice(0, 8) })
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label>Typ úvazku (lze vybrat oba)</Label>
                <div className="flex gap-2">
                  {(["HPP", "DPP"] as const).map((t) => {
                    const selected = (edit.employment_types ?? []).includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          const curr: string[] = edit.employment_types ?? [];
                          let next = selected ? curr.filter((x) => x !== t) : [...curr, t];
                          if (next.length === 0) next = [t]; // alespoň jeden
                          setEdit({ ...edit, employment_types: next });
                        }}
                        className={cn(
                          "flex-1 rounded-md border-2 px-3 py-2 text-sm font-semibold transition",
                          selected
                            ? t === "DPP"
                              ? "border-violet-400 bg-violet-50 text-violet-800"
                              : "border-primary bg-primary/10 text-primary"
                            : "border-border bg-card text-muted-foreground hover:border-input",
                        )}
                      >
                        {selected && <Check className="mr-1 inline h-3 w-3" />}
                        {t === "HPP"
                          ? "HPP – hlavní pracovní poměr"
                          : "DPP – dohoda o provedení práce"}
                      </button>
                    );
                  })}
                </div>
                {(edit.employment_types ?? []).includes("DPP") && (
                  <p className="text-xs text-muted-foreground">
                    DPP – docházka se vyplňuje automaticky podle zadaného počtu hodin v měsíci.
                  </p>
                )}
              </div>
              <div className="grid gap-2">
                <Label>Barva avatara</Label>
                <div className="flex gap-2">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setEdit({ ...edit, avatar_color: c })}
                      className={cn(
                        "h-9 w-9 rounded-full border-2",
                        avatarClasses(c),
                        edit.avatar_color === c ? "ring-2 ring-primary ring-offset-2" : "",
                      )}
                    >
                      {edit.avatar_color === c && <Check className="mx-auto h-4 w-4" />}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <Label>Může schvalovat absence</Label>
                <Switch
                  checked={edit.can_approve_absences}
                  onCheckedChange={(v) => setEdit({ ...edit, can_approve_absences: v })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label>Aktivní</Label>
                <Switch
                  checked={edit.active}
                  onCheckedChange={(v) => setEdit({ ...edit, active: v })}
                />
              </div>
              <div className="grid gap-2">
                <Label>Přiřazený uživatel (přihlášení do aplikace)</Label>
                <Select
                  value={edit.user_id ?? "__none"}
                  onValueChange={(v) => setEdit({ ...edit, user_id: v === "__none" ? null : v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Bez přiřazení" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Bez přiřazení (jen kiosk)</SelectItem>
                    {(users ?? []).map((u: any) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.full_name || u.email || u.id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Po přiřazení vidí tento zaměstnanec v Docházce jen své vlastní záznamy a žádosti.
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Zrušit
            </Button>
            <Button onClick={save}>Uložit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============= Shifts =============
function ShiftsTab() {
  const qc = useQueryClient();
  const fetchS = useServerFn(listShifts);
  const upsert = useServerFn(upsertShift);
  const { data } = useQuery({ queryKey: ["dochazka", "shifts"], queryFn: () => fetchS({}) });
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<any>(null);

  function openNew() {
    setEdit({ name: "", start_time: "08:00", end_time: "16:30", color: "sky" });
    setOpen(true);
  }
  function openEdit(s: any) {
    setEdit({
      ...s,
      start_time: (s.start_time as string).slice(0, 5),
      end_time: (s.end_time as string).slice(0, 5),
    });
    setOpen(true);
  }
  async function save() {
    try {
      await upsert({ data: edit });
      toast.success("Uloženo");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["dochazka", "shifts"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Chyba");
    }
  }
  return (
    <div className="mt-4 space-y-3">
      <div className="flex justify-end">
        <Button onClick={openNew}>
          <Plus className="mr-1 h-4 w-4" /> Nová směna
        </Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {(data ?? []).map((s) => (
          <Card key={s.id} className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <Badge className={cn("border", shiftClasses(s.color))}>{s.name}</Badge>
                <p className="mt-2 font-mono text-xl tabular-nums">
                  {(s.start_time as string).slice(0, 5)} – {(s.end_time as string).slice(0, 5)}
                </p>
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" onClick={() => openEdit(s)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <RequestDeleteButton
                  entityType="attendance_shifts"
                  entityId={s.id}
                  entityLabel={s.name}
                  size="icon"
                  className="text-destructive"
                  title="Požádat o smazání směny"
                />
              </div>
            </div>
          </Card>
        ))}
        {(data ?? []).length === 0 && (
          <p className="text-sm text-muted-foreground">Zatím žádné směny.</p>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{edit?.id ? "Upravit směnu" : "Nová směna"}</DialogTitle>
          </DialogHeader>
          {edit && (
            <div className="space-y-3">
              <div className="grid gap-2">
                <Label>Název</Label>
                <Input
                  value={edit.name}
                  onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label>Od</Label>
                  <Input
                    type="time"
                    value={edit.start_time}
                    onChange={(e) => setEdit({ ...edit, start_time: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Do</Label>
                  <Input
                    type="time"
                    value={edit.end_time}
                    onChange={(e) => setEdit({ ...edit, end_time: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label>Barva</Label>
                <div className="flex gap-2">
                  {SHIFT_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setEdit({ ...edit, color: c.value })}
                      className={cn(
                        "rounded-full border-2 px-3 py-1 text-xs font-medium",
                        c.className,
                        edit.color === c.value ? "ring-2 ring-primary ring-offset-2" : "",
                      )}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Zrušit
            </Button>
            <Button onClick={save}>Uložit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============= Records =============
// AutoFillButton byl přesunut do super admin sekce: /admin/dochazka

async function exportMyRecords(
  records: any[],
  empMap: Map<string, any>,
  shiftMap: Map<string, any>,
  format: "csv" | "xlsx",
  opts?: { monthLabel?: string },
) {
  const header = [
    "Datum",
    "Zaměstnanec",
    "Směna",
    "Příchod",
    "Odchod",
    "Pauza (min)",
    "Hodiny",
    "Stav",
    "Poznámka",
  ];
  const rows = records.map((r) => {
    const emp = empMap.get(r.employee_id) as any;
    const sh = r.shift_id ? (shiftMap.get(r.shift_id) as any) : null;
    return [
      r.date,
      emp?.name ?? "",
      sh?.name ?? "",
      r.check_in ? new Date(r.check_in).toLocaleString("cs-CZ") : "",
      r.check_out ? new Date(r.check_out).toLocaleString("cs-CZ") : "",
      String(r.break_duration ?? 0),
      String(r.hours_worked ?? 0),
      String(r.approval_status ?? "draft"),
      String(r.note ?? "").replace(/[\r\n;]/g, " "),
    ];
  });
  const empName = (empMap.get(records[0]?.employee_id) as any)?.name ?? "moje";
  const safeName = empName.replace(/\s+/g, "-").toLowerCase();
  const stamp = opts?.monthLabel ?? new Date().toISOString().slice(0, 10);
  if (format === "csv") {
    const csv = [header, ...rows]
      .map((r) => r.map(safeCsvCell).join(";"))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dochazka-${safeName}-${stamp}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  } else {
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
    XLSX.utils.book_append_sheet(wb, ws, "Docházka");
    XLSX.writeFile(wb, `dochazka-${safeName}-${stamp}.xlsx`);
  }
}

// ============= Moje statistiky (zaměstnanec) =============
function MyStatsPanel({
  visibleRecords,
  empMap,
  shiftMap,
  dailyThr,
}: {
  visibleRecords: any[];
  empMap: Map<string, any>;
  shiftMap: Map<string, any>;
  dailyThr: number;
}) {
  const fetchAbs = useServerFn(listAbsences);
  const { data: absences } = useQuery({
    queryKey: ["dochazka", "absences", "me"],
    queryFn: () => fetchAbs({ data: { mine: true } }),
  });

  const [month, setMonth] = useState(() => todayISODate().slice(0, 7));

  const monthRecords = useMemo(
    () => visibleRecords.filter((r) => r.date?.startsWith(month)),
    [visibleRecords, month],
  );

  const stats = useMemo(() => {
    const totalHours = monthRecords.reduce((s, r) => s + Number(r.hours_worked ?? 0), 0);
    const days = new Set(monthRecords.filter((r) => r.check_out).map((r) => r.date)).size;
    const avg = days > 0 ? totalHours / days : 0;
    let over = 0;
    let under = 0;
    for (const r of monthRecords) {
      if (!r.check_out) continue;
      const sh = r.shift_id ? (shiftMap.get(r.shift_id) as any) : null;
      const expected =
        sh?.start_time && sh?.end_time
          ? expectedHoursWorked(sh.start_time, sh.end_time, Number(r.break_duration ?? 0))
          : dailyThr;
      const diff = Number(r.hours_worked ?? 0) - expected;
      if (diff > 0) over += diff;
      else if (diff < 0) under += -diff;
    }
    const absList = (absences ?? []).filter((a: any) => {
      // překryv s vybraným měsícem
      return a.start_date?.startsWith(month) || a.end_date?.startsWith(month);
    });
    const pendingAbs = absList.filter((a: any) => a.status === "pending").length;
    const approvedAbs = absList.filter((a: any) => a.status === "approved").length;
    // yearly totals
    const yearPrefix = month.slice(0, 4);
    const yearHours = visibleRecords
      .filter((r) => r.date?.startsWith(yearPrefix))
      .reduce((s, r) => s + Number(r.hours_worked ?? 0), 0);
    return { totalHours, days, avg, over, under, pendingAbs, approvedAbs, yearHours };
  }, [monthRecords, shiftMap, dailyThr, absences, visibleRecords, month]);

  const chartData = useMemo(() => {
    const [y, m] = month.split("-").map(Number);
    if (!y || !m) return [] as { day: string; hodiny: number }[];
    const daysInMonth = new Date(y, m, 0).getDate();
    const byDay = new Map<string, number>();
    for (const r of monthRecords) {
      byDay.set(r.date, (byDay.get(r.date) ?? 0) + Number(r.hours_worked ?? 0));
    }
    const arr: { day: string; hodiny: number }[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      arr.push({ day: String(d), hodiny: Math.round((byDay.get(iso) ?? 0) * 100) / 100 });
    }
    return arr;
  }, [monthRecords, month]);

  const hasData = monthRecords.length > 0;

  return (
    <div className="space-y-3">
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold">Moje statistiky docházky</h3>
            <p className="text-xs text-muted-foreground">
              Přehled za vybraný měsíc, roční součet a export.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-9 w-[160px]"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                exportMyRecords(monthRecords, empMap, shiftMap, "csv", { monthLabel: month })
              }
              disabled={!hasData}
            >
              <Download className="mr-1 h-4 w-4" /> CSV {month}
            </Button>
            <Button
              size="sm"
              onClick={() =>
                exportMyRecords(monthRecords, empMap, shiftMap, "xlsx", { monthLabel: month })
              }
              disabled={!hasData}
            >
              <FileSpreadsheet className="mr-1 h-4 w-4" /> XLSX {month}
            </Button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard
            label="Hodiny (měsíc)"
            value={`${stats.totalHours.toFixed(1)} h`}
            accent="text-primary"
          />
          <StatCard label="Odpracované dny" value={stats.days} accent="text-success" />
          <StatCard
            label="Průměr / den"
            value={`${stats.avg.toFixed(1)} h`}
            accent="text-purple-600"
          />
          <StatCard
            label="Hodiny (rok)"
            value={`${stats.yearHours.toFixed(1)} h`}
            accent="text-foreground/80"
          />
          <StatCard label="Přesčas" value={`+${stats.over.toFixed(1)} h`} accent="text-warning-foreground" />
          <StatCard label="Podčas" value={`−${stats.under.toFixed(1)} h`} accent="text-destructive" />
          <StatCard label="Absence – čeká" value={stats.pendingAbs} accent="text-warning-foreground" />
          <StatCard
            label="Absence – schváleno"
            value={stats.approvedAbs}
            accent="text-success"
          />
        </div>

        <div className="mt-4 h-56 w-full">
          {hasData ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} interval={0} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <RTooltip formatter={(v: any) => [`${Number(v).toFixed(2)} h`, "Hodiny"]} />
                <Bar dataKey="hodiny" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              Žádné záznamy v tomto měsíci.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

function RecordsTab() {
  const qc = useQueryClient();
  const fetchR = useServerFn(listRecords);
  const fetchE = useServerFn(listEmployees);
  const fetchS = useServerFn(listShifts);
  const fetchSettings = useServerFn(getDochazkaSettings);
  const upsert = useServerFn(upsertRecord);
  const requestFn = useServerFn(requestRecord);
  const submitFn = useServerFn(submitRecord);
  const decideFn = useServerFn(decideRecord);
  const bulkDecide = useServerFn(bulkDecideRecords);
  const fetchAccess = useServerFn(getMyAccess);
  const { data: records } = useQuery({
    queryKey: ["dochazka", "records"],
    queryFn: () => fetchR({}),
  });
  const { data: employees } = useQuery({
    queryKey: ["dochazka", "employees"],
    queryFn: () => fetchE({}),
  });
  const { data: shifts } = useQuery({
    queryKey: ["dochazka", "shifts"],
    queryFn: () => fetchS({}),
  });
  const { data: settings } = useQuery({
    queryKey: ["dochazka", "settings"],
    queryFn: () => fetchSettings({}),
  });
  const { data: access } = useQuery({ queryKey: ["my-access"], queryFn: () => fetchAccess({}) });
  const canApprove = !!access?.isAdmin;
  const team = useDochazkaAccess();
  const canDecide = (employeeId: string) => !!team && canDecideAttendance(team, employeeId);
  const showDecisions = canApprove || !!team?.canApproveTeam;
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const empMap = useMemo(() => new Map((employees ?? []).map((e) => [e.id, e])), [employees]);
  const shiftMap = useMemo(() => new Map((shifts ?? []).map((s) => [s.id, s])), [shifts]);
  const dailyThr = Number((settings as any)?.daily_overtime_threshold_hours ?? 8);

  // Všem uživatelům zobrazujeme jejich reálné záznamy (píchnutí z terminálu
  // i ručně doplněné adminem). Skryjeme pouze autogenerované záznamy
  // (Auto-vyplněno…), které vznikly hromadným generováním měsíce.
  const visibleRecords = useMemo(() => {
    const all = records ?? [];
    if (canApprove) return all;
    return all.filter((r: any) => !String(r.note ?? "").startsWith("Auto-vyplněno"));
  }, [records, canApprove]);

  function openNew() {
    const now = new Date();
    const iso = now.toISOString().slice(0, 16);
    setEdit({
      employee_id: employees?.[0]?.id ?? "",
      isNew: true,
      shift_id: shifts?.[0]?.id ?? null,
      date: todayISODate(),
      check_in: iso,
      check_out: "",
      break_duration: 30,
      hours_worked: 0,
      note: "",
    });
    setOpen(true);
  }
  function openEdit(r: any) {
    setEdit({
      ...r,
      check_in: r.check_in ? new Date(r.check_in).toISOString().slice(0, 16) : "",
      check_out: r.check_out ? new Date(r.check_out).toISOString().slice(0, 16) : "",
      note: r.note ?? "",
    });
    setOpen(true);
  }
  async function save() {
    try {
      const payload = {
        ...edit,
        check_in: new Date(edit.check_in).toISOString(),
        check_out: edit.check_out ? new Date(edit.check_out).toISOString() : null,
        break_duration: Number(edit.break_duration) || 0,
        hours_worked: Number(edit.hours_worked) || 0,
        shift_id: edit.shift_id || null,
      };
      if (payload.check_out && payload.check_in) {
        const ms = new Date(payload.check_out).getTime() - new Date(payload.check_in).getTime();
        const breakMs = payload.break_duration * 60_000;
        payload.hours_worked = Math.max(0, Math.round(((ms - breakMs) / 3_600_000) * 100) / 100);
      }
      if (canApprove) {
        const { isNew: _isNew, ...clean } = payload as any;
        await upsert({ data: clean });
        toast.success("Uloženo");
      } else {
        await requestFn({
          data: {
            shift_id: payload.shift_id,
            date: payload.date,
            check_in: payload.check_in,
            check_out: payload.check_out,
            note: payload.note || null,
            break_duration: payload.break_duration,
          },
        });
        toast.success("Odesláno ke schválení super adminovi");
      }
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["dochazka", "records"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Chyba");
    }
  }
  async function submit(id: string) {
    try {
      await submitFn({ data: { id } });
      toast.success("Odesláno ke schválení");
      qc.invalidateQueries({ queryKey: ["dochazka", "records"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Chyba");
    }
  }
  async function decide(id: string, status: "approved" | "rejected") {
    try {
      await decideFn({ data: { id, status } });
      toast.success(status === "approved" ? "Schváleno" : "Zamítnuto");
      qc.invalidateQueries({ queryKey: ["dochazka", "records"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Chyba");
    }
  }
  async function bulk(status: "approved" | "rejected") {
    if (selected.size === 0) return;
    try {
      await bulkDecide({ data: { ids: Array.from(selected), status } });
      toast.success(
        `Hromadně ${status === "approved" ? "schváleno" : "zamítnuto"}: ${selected.size}`,
      );
      setSelected(new Set());
      qc.invalidateQueries({ queryKey: ["dochazka", "records"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Chyba");
    }
  }
  function toggleSelect(id: string) {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <div className="mt-4 space-y-3">
      {!canApprove && (
        <MyStatsPanel
          visibleRecords={visibleRecords.filter((r) => r.employee_id === team?.myEmployeeId)}
          empMap={empMap}
          shiftMap={shiftMap}
          dailyThr={dailyThr}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {showDecisions && selected.size > 0 && (
            <>
              <span className="text-xs text-muted-foreground">Vybráno: {selected.size}</span>
              <Button size="sm" variant="outline" onClick={() => bulk("approved")}>
                <Check className="mr-1 h-4 w-4 text-success" /> Schválit
              </Button>
              <Button size="sm" variant="outline" onClick={() => bulk("rejected")}>
                <X className="mr-1 h-4 w-4 text-destructive" /> Zamítnout
              </Button>
            </>
          )}
        </div>
        <Button onClick={openNew}>
          <Plus className="mr-1 h-4 w-4" />
          {canApprove ? "Nový záznam" : "Nový záznam ke schválení"}
        </Button>
      </div>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              {showDecisions && <TableHead className="w-8"></TableHead>}
              <TableHead>Datum</TableHead>
              <TableHead>Zaměstnanec</TableHead>
              <TableHead>Směna</TableHead>
              <TableHead>Příchod</TableHead>
              <TableHead>Odchod</TableHead>
              <TableHead>Pauza</TableHead>
              <TableHead>Hodiny</TableHead>
              <TableHead>Přesčas / Podčas</TableHead>
              <TableHead>Stav</TableHead>
              <TableHead className="w-24"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRecords.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={showDecisions ? 11 : 10}
                  className="text-center text-muted-foreground"
                >
                  Žádné záznamy.
                </TableCell>
              </TableRow>
            ) : (
              visibleRecords.map((r) => {
                const emp = empMap.get(r.employee_id);
                const sh = r.shift_id ? shiftMap.get(r.shift_id) : null;
                const h = Number(r.hours_worked ?? 0);
                const status = (r as any).approval_status ?? "draft";
                // Přesčas/Podčas = rozdíl oproti plánované délce směny
                // (po odečtení pauzy) nebo oproti dennímu normálnímu úvazku,
                // pokud směna není přiřazena. Kladná hodnota = přesčas,
                // záporná = podčas. Formát je sjednocený, po minutách.
                let expectedHours = dailyThr;
                if (sh?.start_time && sh?.end_time) {
                  expectedHours = expectedHoursWorked(
                    sh.start_time,
                    sh.end_time,
                    Number(r.break_duration ?? 0),
                  );
                }
                const hasDiff = !!r.check_out;
                const diff = hasDiff ? h - expectedHours : 0;
                const diffMinutes = Math.round(diff * 60);
                // Odešel dříve? Porovnání s koncem směny (HH:MM v lokálním čase).
                let leftEarlyMin = 0;
                if (r.check_out && sh?.end_time) {
                  const co = new Date(r.check_out);
                  const [eh, em] = String(sh.end_time)
                    .split(":")
                    .map((x) => Number(x));
                  if (Number.isFinite(eh) && Number.isFinite(em)) {
                    const endRef = new Date(co);
                    endRef.setHours(eh, em, 0, 0);
                    const diffMin = Math.round((endRef.getTime() - co.getTime()) / 60000);
                    if (diffMin > 5) leftEarlyMin = diffMin;
                  }
                }

                return (
                  <TableRow key={r.id}>
                    {showDecisions && (
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selected.has(r.id)}
                          onChange={() => toggleSelect(r.id)}
                          disabled={status === "draft" || !canDecide(r.employee_id)}
                          aria-label={`Vybrat záznam ${emp?.name ?? ""} ${formatDate(r.date)}`}
                        />
                      </TableCell>
                    )}
                    <TableCell className="font-mono text-xs">{formatDate(r.date)}</TableCell>
                    <TableCell className="font-medium">{emp?.name ?? "—"}</TableCell>
                    <TableCell>
                      {sh ? (
                        <Badge variant="outline" className={cn("border", shiftClasses(sh.color))}>
                          {sh.name}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono">{formatTime(r.check_in)}</TableCell>
                    <TableCell className="font-mono">
                      {r.check_out ? (
                        <div className="flex items-center gap-1">
                          <span>{formatTime(r.check_out)}</span>
                          {leftEarlyMin > 0 && (
                            <Badge
                              variant="outline"
                              className="border-destructive/30 bg-destructive/10 text-destructive text-[10px]"
                            >
                              Dříve o{" "}
                              {leftEarlyMin >= 60
                                ? `${Math.floor(leftEarlyMin / 60)}h ${leftEarlyMin % 60}m`
                                : `${leftEarlyMin}m`}
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <Badge variant="secondary" className="bg-warning/10 text-warning-foreground">
                          v práci
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">{r.break_duration} min</TableCell>
                    <TableCell className="font-mono font-semibold">{formatHours(h)}</TableCell>
                    <TableCell>
                      {hasDiff ? (
                        diffMinutes > 0 ? (
                          <Badge
                            variant="outline"
                            className="border-warning/30 bg-warning/10 text-warning-foreground text-[10px]"
                          >
                            +{formatHours(diffMinutes / 60)}
                          </Badge>
                        ) : diffMinutes < 0 ? (
                          <Badge
                            variant="outline"
                            className="border-destructive/30 bg-destructive/10 text-destructive text-[10px]"
                          >
                            −{formatHours(Math.abs(diffMinutes) / 60)}
                          </Badge>
                        ) : (
                          <span className="text-xs text-success">0h 0m</span>
                        )
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {status === "draft" && <Badge variant="outline">Koncept</Badge>}
                      {status === "submitted" && (
                        <Badge variant="secondary" className="bg-primary/10 text-primary">
                          Ke schválení
                        </Badge>
                      )}
                      {status === "approved" && (
                        <Badge variant="secondary" className="bg-success/10 text-success">
                          Schváleno
                        </Badge>
                      )}
                      {status === "rejected" && (
                        <Badge variant="secondary" className="bg-destructive/10 text-destructive">
                          Zamítnuto
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {status === "draft" && (canApprove || r.employee_id === team?.myEmployeeId) && (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => submit(r.id)}
                            title="Odeslat ke schválení"
                          >
                            <Send className="h-4 w-4 text-primary" />
                          </Button>
                        )}
                        {canDecide(r.employee_id) && status !== "draft" && (
                          <>
                            {status !== "approved" && (
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => decide(r.id, "approved")}
                                title={status === "rejected" ? "Změnit na schváleno" : "Schválit"}
                              >
                                <Check className="h-4 w-4 text-success" />
                              </Button>
                            )}
                            {status !== "rejected" && (
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => decide(r.id, "rejected")}
                                title={status === "approved" ? "Změnit na zamítnuto" : "Zamítnout"}
                              >
                                <X className="h-4 w-4 text-destructive" />
                              </Button>
                            )}
                          </>
                        )}
                        {canApprove && (
                          <Button size="icon" variant="ghost" onClick={() => openEdit(r)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                        {canApprove && (
                          <RequestDeleteButton
                            entityType="attendance_records"
                            entityId={r.id}
                            entityLabel={`Docházka ${formatDate(r.date)} – ${empMap.get(r.employee_id)?.name ?? ""}`}
                            size="icon"
                            className="text-destructive"
                            title="Požádat o smazání záznamu"
                          />
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{edit?.id ? "Upravit záznam" : "Nový záznam"}</DialogTitle>
          </DialogHeader>
          {edit && (
            <div className="space-y-3">
              {canApprove ? (
                <div className="grid gap-2">
                  <Label>Zaměstnanec</Label>
                  <Select
                    value={edit.employee_id}
                    onValueChange={(v) => setEdit({ ...edit, employee_id: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(employees ?? []).map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {e.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                  Záznam se zapíše na váš účet a odešle se ke schválení super adminovi.
                </p>
              )}
              <div className="grid gap-2">
                <Label>Směna</Label>
                <Select
                  value={edit.shift_id ?? "_none"}
                  onValueChange={(v) => setEdit({ ...edit, shift_id: v === "_none" ? null : v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_none">Bez směny</SelectItem>
                    {(shifts ?? []).map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Datum</Label>
                <Input
                  type="date"
                  value={edit.date}
                  onChange={(e) => setEdit({ ...edit, date: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label>Příchod</Label>
                  <Input
                    type="datetime-local"
                    value={edit.check_in}
                    onChange={(e) => setEdit({ ...edit, check_in: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Odchod</Label>
                  <Input
                    type="datetime-local"
                    value={edit.check_out}
                    onChange={(e) => setEdit({ ...edit, check_out: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label>Pauza (min)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={edit.break_duration}
                    onChange={(e) => setEdit({ ...edit, break_duration: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Hodiny (auto)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={edit.hours_worked}
                    onChange={(e) => setEdit({ ...edit, hours_worked: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label>Poznámka</Label>
                <Textarea
                  value={edit.note}
                  onChange={(e) => setEdit({ ...edit, note: e.target.value })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Zrušit
            </Button>
            <Button onClick={save}>Uložit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============= Absences =============
function AbsencesTab() {
  const qc = useQueryClient();
  const fetchA = useServerFn(listAbsences);
  const fetchE = useServerFn(listEmployees);
  const fetchR = useServerFn(listResolvers);
  const upsert = useServerFn(upsertAbsence);
  const resolve = useServerFn(resolveAbsence);
  const { data: absences } = useQuery({
    queryKey: ["dochazka", "absences"],
    queryFn: () => fetchA({}),
  });
  const { data: employees } = useQuery({
    queryKey: ["dochazka", "employees"],
    queryFn: () => fetchE({}),
  });
  const { data: resolvers } = useQuery({
    queryKey: ["dochazka", "resolvers"],
    queryFn: () => fetchR(),
  });
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<any>(null);

  const empMap = useMemo(() => new Map((employees ?? []).map((e) => [e.id, e])), [employees]);
  const resolverMap = useMemo(
    () => new Map((resolvers ?? []).map((p: any) => [p.id, p.full_name || p.email])),
    [resolvers],
  );

  const team = useDochazkaAccess();
  // Za ostatní podává žádost jen administrátor; vedoucí tým pouze schvaluje.
  const requestEmployees = (employees ?? []).filter(
    (e) => team?.canApproveAll || e.id === team?.myEmployeeId,
  );

  function openNew() {
    setEdit({
      employee_id: requestEmployees[0]?.id ?? "",
      type: "dovolena",
      start_date: todayISODate(),
      end_date: todayISODate(),
      note: "",
      requested_resolver: "",
    });
    setOpen(true);
  }
  async function save() {
    try {
      const payload = { ...edit, requested_resolver: edit.requested_resolver || null };
      await upsert({ data: payload });
      toast.success("Uloženo");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["dochazka", "absences"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Chyba");
    }
  }
  async function decide(id: string, status: "approved" | "rejected") {
    try {
      await resolve({ data: { id, status } });
      toast.success(status === "approved" ? "Schváleno" : "Zamítnuto");
      qc.invalidateQueries({ queryKey: ["dochazka", "absences"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Chyba");
    }
  }
  return (
    <div className="mt-4 space-y-3">
      <div className="flex justify-end">
        <Button onClick={openNew}>
          <Plus className="mr-1 h-4 w-4" /> Nová žádost
        </Button>
      </div>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Zaměstnanec</TableHead>
              <TableHead>Typ</TableHead>
              <TableHead>Od</TableHead>
              <TableHead>Do</TableHead>
              <TableHead>Poznámka</TableHead>
              <TableHead>Stav</TableHead>
              <TableHead className="w-40"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(absences ?? []).length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground">
                  Žádné absence.
                </TableCell>
              </TableRow>
            ) : (
              (absences ?? []).map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">
                    {empMap.get(a.employee_id)?.name ?? "—"}
                  </TableCell>
                  <TableCell>{ABSENCE_TYPE_LABEL[a.type] ?? a.type}</TableCell>
                  <TableCell className="font-mono text-xs">{formatDate(a.start_date)}</TableCell>
                  <TableCell className="font-mono text-xs">{formatDate(a.end_date)}</TableCell>
                  <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                    {a.note ?? "—"}
                  </TableCell>
                  <TableCell>
                    {a.status === "pending" && (
                      <Badge variant="secondary" className="bg-warning/10 text-warning-foreground">
                        Čeká
                      </Badge>
                    )}
                    {a.status === "approved" && (
                      <Badge variant="secondary" className="bg-success/10 text-success">
                        Schváleno
                      </Badge>
                    )}
                    {a.status === "rejected" && (
                      <Badge variant="secondary" className="bg-destructive/10 text-destructive">
                        Zamítnuto
                      </Badge>
                    )}
                    {a.resolved_by && a.status !== "pending" && (
                      <div className="mt-0.5 text-[10px] text-muted-foreground">
                        {resolverMap.get(a.resolved_by) ?? "neznámý"}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {a.status === "pending" &&
                        (team?.canApproveAll ||
                          (team?.canApproveTeam && team.departmentEmployeeIds.includes(a.employee_id))) && (
                        <>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => decide(a.id, "approved")}
                            title="Schválit"
                          >
                            <Check className="h-4 w-4 text-success" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => decide(a.id, "rejected")}
                            title="Zamítnout"
                          >
                            <X className="h-4 w-4 text-destructive" />
                          </Button>
                        </>
                      )}
                      <RequestDeleteButton
                        entityType="attendance_absences"
                        entityId={a.id}
                        entityLabel={`${ABSENCE_TYPE_LABEL[a.type] ?? a.type} ${formatDate(a.start_date)}–${formatDate(a.end_date)}`}
                        size="icon"
                        className="text-destructive"
                        title="Požádat o smazání absence"
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nová žádost o volno</DialogTitle>
          </DialogHeader>
          {edit && (
            <div className="space-y-3">
              <div className="grid gap-2">
                <Label>Zaměstnanec</Label>
                <Select
                  value={edit.employee_id}
                  onValueChange={(v) => setEdit({ ...edit, employee_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {requestEmployees.map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Typ</Label>
                <Select value={edit.type} onValueChange={(v) => setEdit({ ...edit, type: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ABSENCE_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label>Od</Label>
                  <Input
                    type="date"
                    value={edit.start_date}
                    onChange={(e) => setEdit({ ...edit, start_date: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Do</Label>
                  <Input
                    type="date"
                    value={edit.end_date}
                    onChange={(e) => setEdit({ ...edit, end_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label>Poznámka</Label>
                <Textarea
                  value={edit.note}
                  onChange={(e) => setEdit({ ...edit, note: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label>Žádám o schválení</Label>
                <Select
                  value={edit.requested_resolver || "__any"}
                  onValueChange={(v) =>
                    setEdit({ ...edit, requested_resolver: v === "__any" ? "" : v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__any">Kteréhokoliv vedoucího</SelectItem>
                    {(resolvers ?? []).map((r: any) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.full_name || r.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Vybrané osobě dorazí e-mail s žádostí.
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Zrušit
            </Button>
            <Button onClick={save}>Uložit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============= Alerts (notifications + settings) =============
function AlertsTab() {
  const qc = useQueryClient();
  const fetchN = useServerFn(listNotifications);
  const mark = useServerFn(markNotificationRead);
  const markAll = useServerFn(markAllNotificationsRead);
  const getSettings = useServerFn(getDochazkaSettings);
  const updSettings = useServerFn(updateDochazkaSettings);

  const { data: notifs } = useQuery({
    queryKey: ["dochazka", "notifications"],
    queryFn: () => fetchN({}),
  });
  const { data: settings } = useQuery({
    queryKey: ["dochazka", "settings"],
    queryFn: () => getSettings({}),
  });

  async function setting(field: string, value: any) {
    try {
      await updSettings({ data: { [field]: value } });
      qc.invalidateQueries({ queryKey: ["dochazka", "settings"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Chyba");
    }
  }

  return (
    <div className="mt-4 grid gap-4 md:grid-cols-3">
      <Card className="md:col-span-2 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Upozornění</h3>
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              await markAll({});
              qc.invalidateQueries({ queryKey: ["dochazka", "notifications"] });
            }}
          >
            Označit vše jako přečtené
          </Button>
        </div>
        <div className="space-y-2">
          {(notifs ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">Žádná upozornění.</p>
          ) : (
            (notifs ?? []).map((n) => (
              <div
                key={n.id}
                className={cn(
                  "flex items-start gap-3 rounded-lg border p-3",
                  n.read ? "bg-muted/30" : "bg-background",
                )}
              >
                {n.read ? (
                  <BellOff className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <BellRing className="h-4 w-4 text-primary" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="text-xs text-muted-foreground">{n.message}</p>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    {new Date(n.created_at).toLocaleString("cs-CZ")}
                  </p>
                </div>
                {!n.read && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      await mark({ data: { id: n.id, read: true } });
                      qc.invalidateQueries({ queryKey: ["dochazka", "notifications"] });
                    }}
                  >
                    Přečteno
                  </Button>
                )}
              </div>
            ))
          )}
        </div>
      </Card>

      <Card className="p-4">
        <h3 className="mb-3 text-sm font-semibold">Nastavení</h3>
        {!settings ? (
          <p className="text-xs text-muted-foreground">Načítám…</p>
        ) : (
          <div className="space-y-3 text-sm">
            <Row
              label="Upozorňovat na pozdní příchod"
              checked={settings.notify_employee_late}
              onChange={(v) => setting("notify_employee_late", v)}
            />
            <Row
              label="Upozorňovat manažera na absenci"
              checked={settings.notify_manager_no_show}
              onChange={(v) => setting("notify_manager_no_show", v)}
            />
            <Row
              label="Žádosti o absenci – schvalování"
              checked={settings.notify_manager_absence_pending}
              onChange={(v) => setting("notify_manager_absence_pending", v)}
            />
            <Row
              label="Informovat zaměstnance o vyřešení"
              checked={settings.notify_employee_absence_resolved}
              onChange={(v) => setting("notify_employee_absence_resolved", v)}
            />
            <div className="grid gap-1">
              <Label className="text-xs">Tolerance pozdního příchodu (min)</Label>
              <Input
                type="number"
                value={settings.late_arrival_buffer_minutes}
                onChange={(e) => setting("late_arrival_buffer_minutes", Number(e.target.value))}
              />
            </div>
            <div className="grid gap-1">
              <Label className="text-xs">Prefix zpráv</Label>
              <Input
                value={settings.custom_message_prefix}
                onChange={(e) => setting("custom_message_prefix", e.target.value)}
              />
            </div>
            <div className="mt-2 border-t pt-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Zaokrouhlování & přesčasy
              </p>
              <div className="grid gap-1">
                <Label className="text-xs">
                  Zaokrouhlení odpracovaných hodin (min, 0 = vypnuto)
                </Label>
                <Select
                  value={String((settings as any).rounding_minutes ?? 0)}
                  onValueChange={(v) => setting("rounding_minutes", Number(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Vypnuto (přesně)</SelectItem>
                    <SelectItem value="5">5 min</SelectItem>
                    <SelectItem value="10">10 min</SelectItem>
                    <SelectItem value="15">15 min (čtvrthodina)</SelectItem>
                    <SelectItem value="30">30 min (půlhodina)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="mt-2 grid gap-1">
                <Label className="text-xs">Práh denního přesčasu (h)</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  value={(settings as any).daily_overtime_threshold_hours ?? 8}
                  onChange={(e) =>
                    setting("daily_overtime_threshold_hours", Number(e.target.value))
                  }
                />
              </div>
              <div className="mt-2 grid gap-1">
                <Label className="text-xs">Práh týdenního přesčasu (h)</Label>
                <Input
                  type="number"
                  step="1"
                  min="0"
                  value={(settings as any).weekly_overtime_threshold_hours ?? 40}
                  onChange={(e) =>
                    setting("weekly_overtime_threshold_hours", Number(e.target.value))
                  }
                />
              </div>
              <div className="mt-3 flex items-center justify-between">
                <Label className="text-xs">Vyžadovat schválení záznamů docházky</Label>
                <Switch
                  checked={!!(settings as any).require_record_approval}
                  onCheckedChange={(v) => setting("require_record_approval", v)}
                />
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function Row({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span>{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

// ============= Export =============
function ExportTab() {
  const fetchR = useServerFn(listRecords);
  const fetchE = useServerFn(listEmployees);
  const fetchS = useServerFn(listShifts);
  const fetchSettings = useServerFn(getDochazkaSettings);
  const { data: records } = useQuery({
    queryKey: ["dochazka", "records"],
    queryFn: () => fetchR({}),
  });
  const { data: employees } = useQuery({
    queryKey: ["dochazka", "employees"],
    queryFn: () => fetchE({}),
  });
  const { data: shifts } = useQuery({
    queryKey: ["dochazka", "shifts"],
    queryFn: () => fetchS({}),
  });
  const { data: settings } = useQuery({
    queryKey: ["dochazka", "settings"],
    queryFn: () => fetchSettings({}),
  });
  const [month, setMonth] = useState(() => todayISODate().slice(0, 7));
  const [selectedEmpId, setSelectedEmpId] = useState<string>("");

  const empMap = useMemo(() => new Map((employees ?? []).map((e) => [e.id, e])), [employees]);
  const filtered = useMemo(
    () => (records ?? []).filter((r) => r.date.startsWith(month)),
    [records, month],
  );
  const filteredHpp = useMemo(
    () =>
      filtered.filter((r) => {
        const types = (empMap.get(r.employee_id) as any)?.employment_types ?? ["HPP"];
        return types.includes("HPP");
      }),
    [filtered, empMap],
  );
  const filteredDpp = useMemo(
    () =>
      filtered.filter((r) => {
        const types = (empMap.get(r.employee_id) as any)?.employment_types ?? [];
        return types.includes("DPP");
      }),
    [filtered, empMap],
  );

  function downloadCsv(filename: string, rows: string[][]) {
    const csv = rows
      .map((r) => r.map(safeCsvCell).join(";"))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function downloadXlsx(filename: string, sheets: Array<{ name: string; rows: any[][] }>) {
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();
    for (const s of sheets) {
      const ws = XLSX.utils.aoa_to_sheet(s.rows);
      XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
    }
    XLSX.writeFile(wb, filename);
  }

  const dailyThr = Number((settings as any)?.daily_overtime_threshold_hours ?? 8);

  function buildPayrollRows(list: typeof filtered) {
    // Souhrn pro mzdovou účtárnu: po zaměstnancích — odpracované hodiny, počet dní, přesčasy
    const byEmp = new Map<
      string,
      { name: string; type: string; days: Set<string>; hours: number; overtime: number }
    >();
    for (const r of list) {
      const e: any = empMap.get(r.employee_id);
      const key = r.employee_id;
      const cur = byEmp.get(key) ?? {
        name: e?.name ?? "—",
        type: (e?.employment_types ?? ["HPP"]).join("+"),
        days: new Set<string>(),
        hours: 0,
        overtime: 0,
      };
      cur.days.add(r.date);
      const h = Number(r.hours_worked ?? 0);
      cur.hours += h;
      if (h > dailyThr) cur.overtime += h - dailyThr;
      byEmp.set(key, cur);
    }
    const header = [
      "Zaměstnanec",
      "Úvazek",
      "Odpracované dny",
      "Hodiny celkem",
      "Z toho přesčas (h)",
    ];
    const rows: any[][] = [header];
    for (const v of byEmp.values()) {
      rows.push([
        v.name,
        v.type,
        v.days.size,
        Math.round(v.hours * 100) / 100,
        Math.round(v.overtime * 100) / 100,
      ]);
    }
    return rows;
  }

  function buildRows(list: typeof filtered, includeType: boolean) {
    const shiftMap = new Map((shifts ?? []).map((s) => [s.id, s.name]));
    const header = [
      "Datum",
      "Zaměstnanec",
      ...(includeType ? ["Úvazek"] : []),
      "Směna",
      "Příchod",
      "Odchod",
      "Pauza (min)",
      "Hodiny",
      "Poznámka",
    ];
    const rows = list.map((r) => {
      const e = empMap.get(r.employee_id) as any;
      return [
        r.date,
        e?.name ?? "",
        ...(includeType ? [(e?.employment_types ?? ["HPP"]).join("+")] : []),
        r.shift_id ? (shiftMap.get(r.shift_id) ?? "") : "",
        r.check_in ? new Date(r.check_in).toLocaleString("cs-CZ") : "",
        r.check_out ? new Date(r.check_out).toLocaleString("cs-CZ") : "",
        String(r.break_duration ?? 0),
        String(r.hours_worked ?? 0),
        (r.note ?? "").replace(/[\r\n;]/g, " "),
      ];
    });
    return [header, ...rows];
  }

  function exportAll() {
    downloadCsv(`dochazka-${month}.csv`, buildRows(filtered, true));
  }
  function exportHpp() {
    downloadCsv(`dochazka-HPP-${month}.csv`, buildRows(filteredHpp, false));
  }
  function exportDpp() {
    downloadCsv(`dochazka-DPP-${month}.csv`, buildRows(filteredDpp, false));
  }

  function exportXlsx() {
    downloadXlsx(`dochazka-${month}.xlsx`, [
      { name: "Souhrn (mzdy)", rows: buildPayrollRows(filtered) },
      { name: "Detail", rows: buildRows(filtered, true) },
      { name: "HPP", rows: buildRows(filteredHpp, false) },
      { name: "DPP", rows: buildRows(filteredDpp, false) },
    ]);
  }

  const filteredEmp = useMemo(
    () => (selectedEmpId ? filtered.filter((r) => r.employee_id === selectedEmpId) : []),
    [filtered, selectedEmpId],
  );
  const selectedEmp = selectedEmpId ? (empMap.get(selectedEmpId) as any) : null;
  const empSafeName = (selectedEmp?.name ?? "zamestnanec").replace(/[^a-zA-Z0-9-_]+/g, "_");
  const empTotalHours = filteredEmp.reduce((s, r) => s + Number(r.hours_worked ?? 0), 0);

  function exportEmpCsv() {
    downloadCsv(`dochazka-${empSafeName}-${month}.csv`, buildRows(filteredEmp, false));
  }
  function exportEmpXlsx() {
    downloadXlsx(`dochazka-${empSafeName}-${month}.xlsx`, [
      { name: "Souhrn", rows: buildPayrollRows(filteredEmp) },
      { name: "Detail", rows: buildRows(filteredEmp, false) },
    ]);
  }

  const totalHours = filtered.reduce((s, r) => s + Number(r.hours_worked ?? 0), 0);
  const totalHppHours = filteredHpp.reduce((s, r) => s + Number(r.hours_worked ?? 0), 0);
  const totalDppHours = filteredDpp.reduce((s, r) => s + Number(r.hours_worked ?? 0), 0);

  return (
    <div className="mt-4 space-y-4">
      <Card className="p-4">
        <h3 className="text-sm font-semibold">Měsíc exportu</h3>
        <div className="mt-3 grid max-w-xs gap-2">
          <Label>Měsíc</Label>
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-4">
          <Badge variant="outline" className="border-input">
            Univerzální
          </Badge>
          <h3 className="mt-2 text-sm font-semibold">Všichni zaměstnanci</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Jeden soubor se sloupcem typu úvazku.
          </p>
          <div className="mt-3 text-sm text-muted-foreground">
            Záznamů: <span className="font-semibold text-foreground">{filtered.length}</span> ·
            Hodin: <span className="font-semibold text-foreground">{totalHours.toFixed(1)}</span>
          </div>
          <Button className="mt-3 w-full" onClick={exportAll} disabled={filtered.length === 0}>
            <Download className="mr-2 h-4 w-4" /> Stáhnout CSV
          </Button>
        </Card>

        <Card className="p-4">
          <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
            HPP
          </Badge>
          <h3 className="mt-2 text-sm font-semibold">Měsíční výkaz HPP</h3>
          <p className="mt-1 text-xs text-muted-foreground">Hlavní pracovní poměr.</p>
          <div className="mt-3 text-sm text-muted-foreground">
            Záznamů: <span className="font-semibold text-foreground">{filteredHpp.length}</span> ·
            Hodin: <span className="font-semibold text-foreground">{totalHppHours.toFixed(1)}</span>
          </div>
          <Button
            className="mt-3 w-full"
            variant="outline"
            onClick={exportHpp}
            disabled={filteredHpp.length === 0}
          >
            <Download className="mr-2 h-4 w-4" /> Stáhnout CSV
          </Button>
        </Card>

        <Card className="p-4">
          <Badge variant="outline" className="border-violet-300 bg-violet-50 text-violet-700">
            DPP
          </Badge>
          <h3 className="mt-2 text-sm font-semibold">Měsíční výkaz DPP</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Docházka DPP se vyplňuje automaticky.
          </p>
          <div className="mt-3 text-sm text-muted-foreground">
            Záznamů: <span className="font-semibold text-foreground">{filteredDpp.length}</span> ·
            Hodin: <span className="font-semibold text-foreground">{totalDppHours.toFixed(1)}</span>
          </div>
          <Button
            className="mt-3 w-full"
            variant="outline"
            onClick={exportDpp}
            disabled={filteredDpp.length === 0}
          >
            <Download className="mr-2 h-4 w-4" /> Stáhnout CSV
          </Button>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge variant="outline" className="border-success/30 bg-success/10 text-success">
              XLSX
            </Badge>
            <h3 className="mt-2 text-sm font-semibold">Měsíční přehled pro mzdovou účtárnu</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Excel sešit se 4 listy: Souhrn (osoba / dny / hodiny / přesčas), Detail, HPP, DPP.
              Přesčas se počítá nad {dailyThr.toFixed(1)} h/den dle nastavení.
            </p>
          </div>
          <Button onClick={exportXlsx} disabled={filtered.length === 0}>
            <FileSpreadsheet className="mr-2 h-4 w-4" /> Stáhnout XLSX
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <Badge variant="outline" className="border-warning/30 bg-warning/10 text-warning-foreground">
          Zaměstnanec
        </Badge>
        <h3 className="mt-2 text-sm font-semibold">Měsíční export pro konkrétního zaměstnance</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Vyberte zaměstnance a stáhněte jeho docházku za zvolený měsíc ({month}).
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="grid gap-2">
            <Label>Zaměstnanec</Label>
            <Select value={selectedEmpId} onValueChange={setSelectedEmpId}>
              <SelectTrigger className="h-9 w-[260px]">
                <SelectValue placeholder="Vyberte zaměstnance" />
              </SelectTrigger>
              <SelectContent>
                {(employees ?? []).map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="text-sm text-muted-foreground">
            Záznamů: <span className="font-semibold text-foreground">{filteredEmp.length}</span> ·
            Hodin: <span className="font-semibold text-foreground">{empTotalHours.toFixed(1)}</span>
          </div>
          <div className="ml-auto flex gap-2">
            <Button
              variant="outline"
              onClick={exportEmpCsv}
              disabled={!selectedEmpId || filteredEmp.length === 0}
            >
              <Download className="mr-2 h-4 w-4" /> CSV
            </Button>
            <Button onClick={exportEmpXlsx} disabled={!selectedEmpId || filteredEmp.length === 0}>
              <FileSpreadsheet className="mr-2 h-4 w-4" /> XLSX
            </Button>
          </div>
        </div>
      </Card>

      <Card className="p-4 text-sm text-muted-foreground">
        <p className="font-semibold text-foreground">Tipy</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Export obsahuje BOM, otevře se správně v Excelu.</li>
          <li>Oddělovač je středník (cs-CZ standard).</li>
          <li>DPP docházku vyplňte hromadně přes „Auto-vyplnit měsíc“ na záložce Záznamy.</li>
          <li>
            XLSX export obsahuje samostatný list „Souhrn“ pro mzdovou účtárnu se zaokrouhleními a
            přesčasy.
          </li>
        </ul>
      </Card>
    </div>
  );
}

// ============= Calendar =============
function CalendarTab() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1); // 1..12

  const fetchCal = useServerFn(getMonthCalendar);
  const { data, isLoading } = useQuery({
    queryKey: ["dochazka", "calendar", year, month],
    queryFn: () => fetchCal({ data: { year, month } }),
  });

  const daysInMonth = new Date(year, month, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  function prev() {
    if (month === 1) {
      setYear(year - 1);
      setMonth(12);
    } else setMonth(month - 1);
  }
  function next() {
    if (month === 12) {
      setYear(year + 1);
      setMonth(1);
    } else setMonth(month + 1);
  }

  // Map[empId][day] = { state, hours }
  const grid = useMemo(() => {
    const m = new Map<string, Map<number, { state: string; hours?: number; type?: string }>>();
    const monthStr = `${year}-${String(month).padStart(2, "0")}`;
    (data?.employees ?? []).forEach((e: any) => m.set(e.id, new Map()));
    (data?.records ?? []).forEach((r: any) => {
      if (!r.date.startsWith(monthStr)) return;
      const day = Number(r.date.slice(8, 10));
      const emp = m.get(r.employee_id);
      if (!emp) return;
      const existing = emp.get(day);
      const hours = (existing?.hours ?? 0) + Number(r.hours_worked ?? 0);
      const state = r.check_out ? "worked" : "in";
      emp.set(day, { state: existing?.state === "in" ? "in" : state, hours });
    });
    (data?.absences ?? []).forEach((a: any) => {
      const sd = new Date(a.start_date);
      const ed = new Date(a.end_date);
      for (let d = new Date(sd); d <= ed; d.setDate(d.getDate() + 1)) {
        if (d.getFullYear() !== year || d.getMonth() + 1 !== month) continue;
        const day = d.getDate();
        const emp = m.get(a.employee_id);
        if (!emp) continue;
        const stateName =
          a.status === "pending"
            ? "abs_pending"
            : a.status === "rejected"
              ? "abs_rejected"
              : `abs_${a.type}`;
        if (!emp.has(day)) emp.set(day, { state: stateName, type: a.type });
      }
    });
    return m;
  }, [data, year, month]);

  function cellClasses(s?: string) {
    if (!s) return "bg-muted/30";
    if (s === "in") return "bg-warning/20 text-warning-foreground";
    if (s === "worked") return "bg-success/20 text-success";
    if (s === "abs_pending") return "bg-secondary text-foreground/80";
    if (s === "abs_rejected") return "bg-destructive/10 text-destructive";
    if (s.startsWith("abs_")) return "bg-primary/10 text-primary";
    return "bg-muted/30";
  }
  function cellLabel(s?: string) {
    if (!s) return "";
    if (s === "in") return "V";
    if (s === "worked") return "✓";
    if (s === "abs_pending") return "?";
    if (s === "abs_rejected") return "✗";
    if (s === "abs_dovolena") return "D";
    if (s === "abs_nemoc") return "N";
    if (s === "abs_lekar") return "L";
    if (s === "abs_neplacene_volno") return "V";
    return "•";
  }

  const monthName = new Date(year, month - 1, 1).toLocaleDateString("cs-CZ", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mt-4 space-y-3">
      <Card className="p-3">
        <div className="flex items-center justify-between">
          <Button size="icon" variant="outline" onClick={prev}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="text-sm font-semibold capitalize">{monthName}</div>
          <Button size="icon" variant="outline" onClick={next}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </Card>

      <Card className="overflow-x-auto p-2">
        {isLoading ? (
          <p className="p-4 text-sm text-muted-foreground">Načítám…</p>
        ) : (data?.employees ?? []).length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">Žádní zaměstnanci.</p>
        ) : (
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-background p-2 text-left font-semibold">
                  Zaměstnanec
                </th>
                {days.map((d) => {
                  const dow = new Date(year, month - 1, d).getDay();
                  const weekend = dow === 0 || dow === 6;
                  return (
                    <th
                      key={d}
                      className={cn("w-7 p-1 text-center font-mono", weekend && "text-destructive")}
                    >
                      {d}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {(data?.employees ?? []).map((e: any) => (
                <tr key={e.id} className="border-t">
                  <td className="sticky left-0 z-10 bg-background p-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-semibold",
                          avatarClasses(e.avatar_color),
                        )}
                      >
                        {initials(e.name)}
                      </span>
                      <span className="truncate font-medium">{e.name}</span>
                    </div>
                  </td>
                  {days.map((d) => {
                    const cell = grid.get(e.id)?.get(d);
                    const dow = new Date(year, month - 1, d).getDay();
                    const weekend = dow === 0 || dow === 6;
                    return (
                      <td key={d} className="p-0.5">
                        <div
                          title={cell?.hours ? `${cell.hours.toFixed(1)} h` : (cell?.state ?? "")}
                          className={cn(
                            "flex h-7 w-7 items-center justify-center rounded text-[10px] font-semibold",
                            cellClasses(cell?.state),
                            !cell && weekend && "bg-muted",
                          )}
                        >
                          {cellLabel(cell?.state)}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card className="p-3 text-xs">
        <p className="mb-2 font-semibold">Legenda</p>
        <div className="flex flex-wrap gap-3 text-muted-foreground">
          <Legend cls="bg-success/20 text-success" label="Odpracováno (✓)" />
          <Legend cls="bg-warning/20 text-warning-foreground" label="V práci (V)" />
          <Legend cls="bg-primary/10 text-primary" label="Absence (D/N/L)" />
          <Legend cls="bg-secondary text-foreground/80" label="Žádost čeká (?)" />
          <Legend cls="bg-destructive/10 text-destructive" label="Zamítnuto (✗)" />
        </div>
      </Card>
    </div>
  );
}

function Legend({ cls, label }: { cls: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("h-4 w-4 rounded", cls)} />
      {label}
    </span>
  );
}

// ============= Generate (admin) =============
function GenerateTab() {
  const qc = useQueryClient();
  const fetchE = useServerFn(listEmployees);
  const fetchS = useServerFn(listShifts);
  const fill = useServerFn(autoFillMonth);
  const { data: employees } = useQuery({
    queryKey: ["dochazka", "employees"],
    queryFn: () => fetchE({}),
  });
  const { data: shifts } = useQuery({
    queryKey: ["dochazka", "shifts"],
    queryFn: () => fetchS({}),
  });

  const today = new Date();
  const defaultMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const [form, setForm] = useState({
    employee_id: "",
    month: defaultMonth,
    hours_per_day: "8",
    start_time: "08:00",
    break_minutes: "30",
    shift_id: "",
    overwrite: false,
  });
  const [busy, setBusy] = useState(false);

  // Generátor je určen jen pro HPP – DPP má vlastní záložku.
  const emps = (employees ?? []).filter((e: any) =>
    ((e.employment_types as string[]) ?? ["HPP"]).includes("HPP"),
  );
  const shs = shifts ?? [];

  async function submit() {
    if (!form.employee_id) {
      toast.error("Vyberte zaměstnance");
      return;
    }
    const [y, m] = form.month.split("-").map(Number);
    const hpd = Number(form.hours_per_day);
    const brk = Number(form.break_minutes);
    if (!Number.isFinite(hpd) || hpd <= 0) {
      toast.error("Zadejte počet hodin na den");
      return;
    }
    if (!Number.isFinite(brk) || brk < 0) {
      toast.error("Zadejte pauzu v minutách");
      return;
    }
    setBusy(true);
    try {
      const r = await fill({
        data: {
          employee_id: form.employee_id,
          year: y,
          month: m,
          mode: "HPP",
          hours_per_day: hpd,
          start_time: form.start_time,
          break_minutes: brk,
          shift_id: form.shift_id || null,
          overwrite: form.overwrite,
        },
      });
      if ((r as any).ok === false) {
        toast.warning((r as any).message ?? "Nic k vygenerování");
        return;
      }
      toast.success(
        `Vygenerováno ${r.created} dní · celkem ${r.total_hours} h${r.skipped ? ` (přeskočeno ${r.skipped})` : ""}`,
      );
      // Auto-download CSV
      if (r.csv) {
        const blob = new Blob([r.csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = r.filename ?? `dochazka_${form.month}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
      qc.invalidateQueries({ queryKey: ["dochazka"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Chyba");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mt-4 max-w-3xl space-y-3 p-5">
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
          HPP
        </Badge>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Sparkles className="h-5 w-5 text-primary" />
          Generování docházky pro HPP
        </h2>
      </div>
      <p className="text-sm text-muted-foreground">
        Hromadné vygenerování docházky za měsíc pro zaměstnance s hlavním pracovním poměrem. Výstup
        je CSV výkaz.
      </p>

      <div className="grid gap-2">
        <Label>Zaměstnanec (HPP)</Label>
        <Select
          value={form.employee_id}
          onValueChange={(v) => setForm({ ...form, employee_id: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder={emps.length ? "Vyberte…" : "Žádný zaměstnanec s HPP"} />
          </SelectTrigger>
          <SelectContent>
            {emps.map((e: any) => (
              <SelectItem key={e.id} value={e.id}>
                {e.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label>Měsíc</Label>
          <Input
            type="month"
            value={form.month}
            onChange={(e) => setForm({ ...form, month: e.target.value })}
          />
        </div>
        <div className="grid gap-2">
          <Label>Hodin na pracovní den</Label>
          <Input
            type="number"
            inputMode="decimal"
            step="0.25"
            min="0.25"
            max="24"
            value={form.hours_per_day}
            onChange={(e) => setForm({ ...form, hours_per_day: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="grid gap-2">
          <Label>Začátek</Label>
          <Input
            type="time"
            value={form.start_time}
            onChange={(e) => setForm({ ...form, start_time: e.target.value })}
          />
        </div>
        <div className="grid gap-2">
          <Label>Pauza (min)</Label>
          <Input
            type="number"
            inputMode="numeric"
            min="0"
            max="240"
            value={form.break_minutes}
            onChange={(e) => setForm({ ...form, break_minutes: e.target.value })}
          />
        </div>
        <div className="grid gap-2">
          <Label>Směna</Label>
          <Select
            value={form.shift_id || "__none"}
            onValueChange={(v) => setForm({ ...form, shift_id: v === "__none" ? "" : v })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">Bez směny</SelectItem>
              {shs.map((s: any) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className="rounded bg-warning/10 p-2 text-xs text-warning-foreground">
        Dny s již existujícím záznamem nebo schválenou/čekající absencí budou přeskočeny.
      </p>

      <label className="flex items-start gap-2 rounded bg-destructive/10 p-2 text-xs text-destructive">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={form.overwrite}
          onChange={(e) => setForm({ ...form, overwrite: e.target.checked })}
        />
        <span>
          <strong>Přepsat stávající koncepty</strong> — smaže rozpracované (neschválené) záznamy v
          měsíci a vygeneruje znovu. Schválené záznamy zůstanou.
        </span>
      </label>

      <div className="flex justify-end pt-2">
        <Button onClick={submit} disabled={busy}>
          <Sparkles className="mr-1 h-4 w-4" />
          {busy ? "Generuji…" : "Vygenerovat"}
        </Button>
      </div>
    </Card>
  );
}

// ============= Generate DPP only (admin) =============
function GenerateDppTab() {
  const qc = useQueryClient();
  const fetchE = useServerFn(listEmployees);
  const fetchS = useServerFn(listShifts);
  const fill = useServerFn(autoFillMonth);
  const { data: employees } = useQuery({
    queryKey: ["dochazka", "employees"],
    queryFn: () => fetchE({}),
  });
  const { data: shifts } = useQuery({
    queryKey: ["dochazka", "shifts"],
    queryFn: () => fetchS({}),
  });

  const today = new Date();
  const defaultMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const [form, setForm] = useState({
    employee_id: "",
    month: defaultMonth,
    total_hours: "100",
    start_time: "08:00",
    break_minutes: "30",
    shift_id: "",
    overwrite: false,
  });
  const [busy, setBusy] = useState(false);

  const emps = (employees ?? []).filter((e: any) =>
    ((e.employment_types as string[]) ?? []).includes("DPP"),
  );
  const shs = shifts ?? [];

  async function submit() {
    if (!form.employee_id) {
      toast.error("Vyberte DPP zaměstnance");
      return;
    }
    const [y, m] = form.month.split("-").map(Number);
    const total = Number(form.total_hours);
    const brk = Number(form.break_minutes);
    if (!Number.isFinite(total) || total <= 0) {
      toast.error("Zadejte celkový počet hodin");
      return;
    }
    if (!Number.isFinite(brk) || brk < 0) {
      toast.error("Zadejte pauzu v minutách");
      return;
    }
    setBusy(true);
    try {
      const r = await fill({
        data: {
          employee_id: form.employee_id,
          year: y,
          month: m,
          mode: "DPP",
          hours_per_day: 8,
          total_hours: total,
          start_time: form.start_time,
          break_minutes: brk,
          shift_id: form.shift_id || null,
          overwrite: form.overwrite,
        },
      });
      if ((r as any).ok === false) {
        toast.warning((r as any).message ?? "Nic k vygenerování");
        return;
      }
      toast.success(
        `Vygenerováno ${r.created} dní · celkem ${r.total_hours} h${r.skipped ? ` (přeskočeno ${r.skipped})` : ""}`,
      );
      if ((r as any).xlsx_base64) {
        const b64 = (r as any).xlsx_base64 as string;
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const blob = new Blob([u8], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = (r as any).xlsx_filename ?? `dochazka_DPP_${form.month}.xlsx`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
      qc.invalidateQueries({ queryKey: ["dochazka"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Chyba");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mt-4 max-w-3xl space-y-3 p-5">
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="border-violet-300 bg-violet-50 text-violet-700">
          DPP
        </Badge>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Sparkles className="h-5 w-5 text-violet-500" />
          Generování docházky pro DPP
        </h2>
      </div>
      <p className="text-sm text-muted-foreground">
        Samostatný generátor pro zaměstnance s dohodou o provedení práce. Výstupem je XLSX
        docházkový list dle šablony.
      </p>

      <div className="grid gap-2">
        <Label>Zaměstnanec (DPP)</Label>
        <Select
          value={form.employee_id}
          onValueChange={(v) => setForm({ ...form, employee_id: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder={emps.length ? "Vyberte…" : "Žádný zaměstnanec s DPP"} />
          </SelectTrigger>
          <SelectContent>
            {emps.map((e: any) => (
              <SelectItem key={e.id} value={e.id}>
                {e.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label>Měsíc</Label>
          <Input
            type="month"
            value={form.month}
            onChange={(e) => setForm({ ...form, month: e.target.value })}
          />
        </div>
        <div className="grid gap-2">
          <Label>Celkem hodin za měsíc</Label>
          <Input
            type="number"
            inputMode="decimal"
            step="0.25"
            min="0.25"
            max="744"
            value={form.total_hours}
            onChange={(e) => setForm({ ...form, total_hours: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="grid gap-2">
          <Label>Začátek</Label>
          <Input
            type="time"
            value={form.start_time}
            onChange={(e) => setForm({ ...form, start_time: e.target.value })}
          />
        </div>
        <div className="grid gap-2">
          <Label>Pauza (min)</Label>
          <Input
            type="number"
            inputMode="numeric"
            min="0"
            max="240"
            value={form.break_minutes}
            onChange={(e) => setForm({ ...form, break_minutes: e.target.value })}
          />
        </div>
        <div className="grid gap-2">
          <Label>Směna</Label>
          <Select
            value={form.shift_id || "__none"}
            onValueChange={(v) => setForm({ ...form, shift_id: v === "__none" ? "" : v })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">Bez směny</SelectItem>
              {shs.map((s: any) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className="rounded bg-warning/10 p-2 text-xs text-warning-foreground">
        Hodiny se rovnoměrně rozprostřou mezi pracovní dny (krok 0,25 h). Dny s existujícím záznamem
        nebo absencí budou přeskočeny.
      </p>

      <label className="flex items-start gap-2 rounded bg-destructive/10 p-2 text-xs text-destructive">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={form.overwrite}
          onChange={(e) => setForm({ ...form, overwrite: e.target.checked })}
        />
        <span>
          <strong>Přepsat stávající koncepty</strong> — smaže rozpracované (neschválené) DPP záznamy
          v měsíci a vygeneruje znovu.
        </span>
      </label>

      <div className="flex justify-end pt-2">
        <Button onClick={submit} disabled={busy}>
          <Sparkles className="mr-1 h-4 w-4" />
          {busy ? "Generuji…" : "Vygenerovat DPP výkaz"}
        </Button>
      </div>
    </Card>
  );
}

// ============= Files (admin) =============
function FilesTab() {
  const fetchE = useServerFn(listEmployees);
  const listFiles = useServerFn(listEmployeeReports);
  const getUrl = useServerFn(getEmployeeReportUrl);
  const { data: employees } = useQuery({
    queryKey: ["dochazka", "employees"],
    queryFn: () => fetchE({}),
  });
  const [employeeId, setEmployeeId] = useState<string>("");
  const {
    data: files,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["dochazka", "files", employeeId],
    queryFn: () =>
      employeeId ? listFiles({ data: { employee_id: employeeId } }) : Promise.resolve([]),
    enabled: !!employeeId,
  });

  async function download(path: string) {
    try {
      const { url } = await getUrl({ data: { path } });
      window.open(url, "_blank");
    } catch (e: any) {
      toast.error(e?.message ?? "Nepodařilo se otevřít soubor");
    }
  }

  return (
    <Card className="mt-4 max-w-3xl space-y-3 p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <FileSpreadsheet className="h-5 w-5 text-success" />
        Archiv výkazů docházky
      </h2>
      <p className="text-sm text-muted-foreground">
        Vygenerované a schválené měsíční výkazy uložené ke každému zaměstnanci.
      </p>
      <div className="grid gap-2">
        <Label>Zaměstnanec</Label>
        <Select value={employeeId} onValueChange={setEmployeeId}>
          <SelectTrigger>
            <SelectValue placeholder="Vyberte…" />
          </SelectTrigger>
          <SelectContent>
            {(employees ?? []).map((e: any) => (
              <SelectItem key={e.id} value={e.id}>
                {e.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {employeeId ? (
        isFetching ? (
          <p className="text-sm text-muted-foreground">Načítám…</p>
        ) : (files?.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">Žádné soubory.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Soubor</TableHead>
                <TableHead>Vytvořeno</TableHead>
                <TableHead className="text-right">Akce</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(files ?? []).map((f: any) => (
                <TableRow key={f.path}>
                  <TableCell className="font-mono text-xs">{f.name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {f.created_at ? new Date(f.created_at).toLocaleString("cs-CZ") : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => download(f.path)}>
                      <Download className="mr-1 h-4 w-4" /> Stáhnout
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )
      ) : null}
      <div>
        <Button variant="ghost" size="sm" onClick={() => refetch()} disabled={!employeeId}>
          Obnovit
        </Button>
      </div>
    </Card>
  );
}
