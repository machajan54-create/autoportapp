import { attentionReasons, ATTENTION_LABEL, type DealStatRow } from "./deals-stats";

export type DealNotificationRow = DealStatRow & { id: string };
export type DealNotification = {
  key: string;
  title: string;
  detail: string;
  to: "/deals/dashboard";
  tone: "info" | "warn" | "danger";
};

export function canReceiveDealNotifications(access: {
  isAdmin: boolean;
  approved: boolean;
  isDepartmentHead: boolean;
  department: string | null;
  hasDealsModule: boolean;
}): boolean {
  return access.isAdmin || (access.approved && access.isDepartmentHead && !!access.department && access.hasDealsModule);
}

export function buildDealNotifications(rows: DealNotificationRow[], since: string, now = new Date()): DealNotification[] {
  const out: DealNotification[] = [];
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague" }).format(now);
  for (const row of rows) {
    const label = `${row.client_name || row.title || "Bez jména"}${row.vehicle ? ` · ${row.vehicle}` : ""}`;
    const owner = row.owner_name || "Nepřiřazeno";
    if (Date.parse(row.created_at) > Date.parse(since) && Date.parse(row.created_at) <= now.getTime()) {
      out.push({
        key: `deal-new-${row.id}-${row.created_at}`,
        title: `Nový obchodní případ: ${label}`,
        detail: `Prodejce: ${owner}`,
        to: "/deals/dashboard",
        tone: "info",
      });
    }
    const reasons = attentionReasons(row, now);
    if (reasons.length > 0) {
      out.push({
        key: `deal-attention-${row.id}-${day}-${reasons.join("-")}-${row.follow_up_at || "none"}-${row.stage_changed_at || row.created_at}`,
        title: `Případ potřebuje pozornost: ${label}`,
        detail: `${owner} · ${reasons.map((reason) => ATTENTION_LABEL[reason]).join(" · ")}`,
        to: "/deals/dashboard",
        tone: reasons.includes("overdue") ? "danger" : "warn",
      });
    }
  }
  return out.sort((a, b) => Number(b.tone === "danger") - Number(a.tone === "danger"));
}