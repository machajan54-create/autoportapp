import { ADMIN_REFETCH_INTERVAL_MS } from "@/lib/polling";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { APP_VERSION, LAST_UPDATE_DATE } from "@/lib/version";
import {
  ShieldCheck,
  FolderKanban,
  LogOut,
  Users,
  Car,
  Menu,
  LayoutDashboard,
  FileText,
  CheckSquare,
  Clock,
  Wrench,
  Search,
  History,
  Briefcase,
  BookOpen,
  Settings,
  ChevronDown,
  ClipboardSignature,
  Sparkles,
  HardDrive,
  Mail,
  Cloud,
  Tv,
  TrendingUp,
  Camera,
  Truck,
} from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyAccess, getPendingApprovalsCount } from "@/lib/claims.functions";
import { countPendingDeletionRequests } from "@/lib/deletion-requests.functions";
import { countPendingApprovalItems } from "@/lib/approvals.functions";
import autoportLogo from "@/assets/autoport-logo.png.asset.json";
import { NotificationsBell } from "@/components/NotificationsBell";
import { CommandPalette } from "@/components/CommandPalette";
import { ReportFeedback } from "@/components/app/ReportFeedback";

type ModuleKey =
  | "claims"
  | "vykupy"
  | "vykupy_external"
  | "users"
  | "approvals"
  | "dashboard"
  | "dochazka"
  | "defects"
  | "deals"
  | "logbook"
  | "tasks"
  | "demo_orders"
  | "evidence_zakazek"
  | "cleaning"
  | "zisky"
  | "work_reports"
  | "photos"
  | "vehicle_intake";

export function AdminShell({
  children,
  requireModule,
}: {
  children: React.ReactNode;
  requireModule?: ModuleKey | ModuleKey[];
}) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [email, setEmail] = useState<string>("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const fetchAccess = useServerFn(getMyAccess);
  const fetchPending = useServerFn(getPendingApprovalsCount);
  const fetchPendingDeletions = useServerFn(countPendingDeletionRequests);
  const fetchPendingApprovals = useServerFn(countPendingApprovalItems);
  const { data: access } = useQuery({
    queryKey: ["my-access"],
    queryFn: () => fetchAccess({}),
  });
  const { data: pending } = useQuery({
    queryKey: ["pending-approvals"],
    queryFn: () => fetchPending({}),
    enabled: !!access?.isAdmin,
    refetchInterval: ADMIN_REFETCH_INTERVAL_MS,
  });
  const { data: pendingDel } = useQuery({
    queryKey: ["pending-deletions"],
    queryFn: () => fetchPendingDeletions({}),
    enabled: !!access?.isAdmin,
    refetchInterval: ADMIN_REFETCH_INTERVAL_MS,
  });
  const { data: pendingAppr } = useQuery({
    queryKey: ["pending-approval-items"],
    queryFn: () => fetchPendingApprovals({}),
    enabled: !!access?.isAdmin,
    refetchInterval: ADMIN_REFETCH_INTERVAL_MS,
  });
  const pendingCount = pending?.count ?? 0;
  const approvalsBadge = (pendingDel?.count ?? 0) + (pendingAppr?.count ?? 0);
  const modules = (access?.modules ?? []) as ReadonlyArray<ModuleKey>;
  const can = (m: ModuleKey) => modules.includes(m);
  const canAny = (m: ModuleKey | ModuleKey[]) =>
    Array.isArray(m) ? m.some((x) => can(x)) : can(m);
  const isAdmin = !!access?.isAdmin;

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const navItem = (to: string, label: string, Icon: typeof FolderKanban, badge?: number) => {
    const active = pathname === to || (to !== "/admin" && pathname.startsWith(to));
    return (
      <Link
        to={to}
        onClick={() => setMobileOpen(false)}
        className={cn(
          "relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
          active
            ? "bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-sidebar-primary"
            : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
        )}
      >
        <Icon className={cn("h-4 w-4 shrink-0", active ? "text-sidebar-primary" : "")} />
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {badge && badge > 0 ? (
          <span className="rounded-full bg-destructive px-2 py-0.5 text-xs font-semibold text-destructive-foreground">
            {badge}
          </span>
        ) : null}
      </Link>
    );
  };

  const section = (title: string, items: React.ReactNode[]) =>
    items.some(Boolean) ? (
      <div className="space-y-0.5">
        <div className="px-3 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-muted">
          {title}
        </div>
        {items}
      </div>
    ) : null;

  const navList = (
    <nav className="flex-1 overflow-y-auto px-3 pb-3">
      {section("Přehled", [
        (access?.isAdmin || can("dashboard")) && <span key="d">{navItem("/dashboard", "Dashboard", LayoutDashboard)}</span>,
        (access?.isAdmin || can("approvals")) && (
          <span key="a">{navItem("/approvals", "Schvalování", CheckSquare, approvalsBadge)}</span>
        ),
        <span key="s">{navItem("/zabezpeceni", "Zabezpečení", ShieldCheck)}</span>,
      ])}
      {section("Prodej", [
        can("deals") && <span key="de">{navItem("/deals", "Obchodní případy", Briefcase)}</span>,
        (can("vykupy") || can("vykupy_external")) && <span key="v">{navItem("/vykupy", "Ojeté vozy", Car)}</span>,
        can("demo_orders") && <span key="do">{navItem("/demo-orders", "Předváděcí vozy", ClipboardSignature)}</span>,
        can("evidence_zakazek") && <span key="e">{navItem("/evidence-zakazek", "Evidence zakázek", ClipboardSignature)}</span>,
        can("zisky") && <span key="zi">{navItem("/zisky", "Zisky", TrendingUp)}</span>,
        (isAdmin || can("photos")) && <span key="fo">{navItem("/fotky", "Fotky", Camera)}</span>,
        (isAdmin || can("vehicle_intake")) && <span key="pv">{navItem("/prebirani-vozu", "Přebírání vozů", Truck)}</span>,
      ])}
      {section("Servis a provoz", [
        can("claims") && <span key="c">{navItem("/admin", "Zakázky", FolderKanban)}</span>,
        <span key="z">{navItem("/zavady", "Závady", Wrench)}</span>,
        <span key="u">{navItem("/ukoly", "Úkoly", CheckSquare)}</span>,
        can("cleaning") && <span key="uk">{navItem("/uklid", "Úklid", Sparkles)}</span>,
        can("logbook") && <span key="l">{navItem("/logbook", "Kniha jízd", BookOpen)}</span>,
      ])}
      {section("Tým", [
        can("dochazka") && <span key="dc">{navItem("/dochazka", "Docházka", Clock)}</span>,
        (isAdmin || can("work_reports")) && <span key="wr">{navItem("/pracovni-report", "Pracovní report", FileText)}</span>,
      ])}
      {access?.isAdmin && (
        <Collapsible defaultOpen={pathname.startsWith("/admin/")} className="mt-4 border-t border-sidebar-border pt-3">
          <CollapsibleTrigger className="group flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground">
            <Settings className="h-4 w-4" />
            <span className="flex-1 text-left">Nastavení</span>
            {pendingCount > 0 ? (
              <span className="rounded-full bg-destructive px-2 py-0.5 text-xs font-semibold text-destructive-foreground">
                {pendingCount}
              </span>
            ) : null}
            <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-1 space-y-1 pl-3">
            {navItem("/admin/audit", "Audit log", History)}
            {navItem("/admin/templates", "Šablony dokumentů", FileText)}
            {navItem("/admin/users", "Uživatelé", Users, pendingCount)}
            {navItem("/admin/storage", "Úspora úložiště", HardDrive)}
            {navItem("/admin/emaily", "Doručování e-mailů", Mail)}
            {navItem("/admin/google-drive", "Google Disk", Cloud)}
            {navItem("/admin/tv", "TV Display", Tv)}
          </CollapsibleContent>
        </Collapsible>
      )}
    </nav>
  );

  const denied =
    access && access.approved === false ? (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h2 className="text-lg font-semibold">Účet čeká na schválení</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Super admin musí váš účet nejprve schválit.
        </p>
        <Button variant="outline" size="sm" className="mt-6" onClick={logout}>
          <LogOut className="mr-2 h-4 w-4" /> Odhlásit
        </Button>
      </div>
    ) : requireModule && access && !canAny(requireModule) ? (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h2 className="text-lg font-semibold">Nemáte přístup k tomuto modulu</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Požádejte super admina o přidělení přístupu.
        </p>
      </div>
    ) : null;

  return (
    <div className="flex min-h-screen w-full bg-background">
      <CommandPalette isAdmin={isAdmin} modules={modules} />
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="flex h-16 items-center border-b border-sidebar-border px-5">
          <img src={autoportLogo.url} alt="Autoport APP" className="h-8 w-auto rounded-md bg-card px-2 py-1 object-contain" />
        </div>
        {navList}
        <div className="border-t border-sidebar-border p-3">
          <div className="truncate px-2 pb-2 text-xs text-sidebar-muted">{email}</div>
          <Button variant="ghost" size="sm" className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" onClick={logout}>
            <LogOut className="mr-2 h-4 w-4" />
            Odhlásit
          </Button>
          <div className="mt-2 px-2 text-[10px] text-sidebar-muted/70">
            Verze {APP_VERSION} · Aktualizováno {LAST_UPDATE_DATE}
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Desktop top bar with search + notifications */}
        <header className="sticky top-0 z-20 hidden h-14 items-center justify-end gap-2 border-b bg-card/90 px-6 backdrop-blur md:flex">
          {access?.approved && <ReportFeedback />}
          <button
            type="button"
            onClick={() => {
              const ev = new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true });
              window.dispatchEvent(ev);
            }}
            className="flex items-center gap-2 rounded-md border bg-background px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Hledat…</span>
            <kbd className="ml-2 rounded border bg-muted px-1.5 py-0.5 text-[10px] font-mono">
              ⌘K
            </kbd>
          </button>
          <NotificationsBell isAdmin={isAdmin} />
        </header>
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-card/95 px-4 backdrop-blur md:hidden">
          <div className="flex items-center gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex w-64 flex-col border-sidebar-border bg-sidebar p-0 text-sidebar-foreground">
                <SheetTitle className="sr-only">Navigace</SheetTitle>
                <div className="flex h-16 items-center border-b border-sidebar-border px-4">
                  <img
                    src={autoportLogo.url}
                    alt="Autoport APP"
                    className="h-8 w-auto rounded-md bg-card px-2 py-1 object-contain"
                  />
                </div>
                {navList}
                <div className="border-t p-3">
                  <div className="truncate px-2 pb-2 text-xs text-muted-foreground">{email}</div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start"
                    onClick={logout}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Odhlásit
                  </Button>
                  <div className="mt-2 px-2 text-[10px] text-muted-foreground/60">
                    Verze {APP_VERSION} · Aktualizováno {LAST_UPDATE_DATE}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
            <Link to="/admin" className="flex items-center" aria-label="Autoport APP">
              <img
                src={autoportLogo.url}
                alt="Autoport APP"
                className="h-7 w-auto object-contain"
              />
            </Link>
          </div>
          <div className="flex items-center gap-1">
            {access?.approved && <ReportFeedback />}
            <Button variant="ghost" size="icon" aria-label="Hledat" onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true }))}>
              <Search className="h-5 w-5" />
            </Button>
            <NotificationsBell isAdmin={isAdmin} />
            <Button variant="ghost" size="icon" onClick={logout} aria-label="Odhlásit">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>
        <main className="min-w-0 flex-1 overflow-x-hidden pb-20 md:pb-0">{denied ?? children}</main>
        <nav aria-label="Rychlá navigace" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-sidebar-border bg-sidebar pb-[env(safe-area-inset-bottom)] text-sidebar-foreground md:hidden">
          {[
            (access?.isAdmin || can("dashboard")) ? { to: "/dashboard" as const, label: "Přehled", icon: LayoutDashboard } : null,
            can("deals") ? { to: "/deals" as const, label: "Obchod", icon: Briefcase } : null,
            (can("vykupy") || can("vykupy_external")) ? { to: "/vykupy" as const, label: "Vozy", icon: Car } : null,
            { to: "/ukoly" as const, label: "Úkoly", icon: CheckSquare },
          ]
            .filter((x): x is { to: "/dashboard" | "/deals" | "/vykupy" | "/ukoly"; label: string; icon: typeof Car } => x !== null)
            .slice(0, 4)
            .map((item) => {
              const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
                    active ? "text-sidebar-primary" : "text-sidebar-muted hover:text-sidebar-foreground",
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-sidebar-muted hover:text-sidebar-foreground"
          >
            <Menu className="h-5 w-5" />
            Menu
          </button>
        </nav>
      </div>
    </div>
  );
}
