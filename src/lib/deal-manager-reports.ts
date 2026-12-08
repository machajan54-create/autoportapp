import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { attentionReasons, ATTENTION_LABEL, type DealStatRow } from "./deals-stats";

export const REPORT_TIME_ZONE = "Europe/Prague";
export type ReportMode = "daily" | "weekly";
export type ReportDeal = DealStatRow & { id: string; owner_id: string | null; ai_summary: string | null };
export type ReportStageChange = { deal_id: string; from_stage: string | null; to_stage: string; changed_at: string; changed_by_name: string | null };

function shiftDay(day: string, days: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function reportWindow(mode: ReportMode, now = new Date()) {
  const today = formatInTimeZone(now, REPORT_TIME_ZONE, "yyyy-MM-dd");
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  const endDay = mode === "daily" ? today : shiftDay(today, -((weekday + 6) % 7));
  const startDay = shiftDay(endDay, mode === "daily" ? -1 : -7);
  const start = fromZonedTime(`${startDay}T00:00:00`, REPORT_TIME_ZONE).toISOString();
  const end = fromZonedTime(`${endDay}T00:00:00`, REPORT_TIME_ZONE).toISOString();
  const label = mode === "daily"
    ? formatInTimeZone(new Date(start), REPORT_TIME_ZONE, "d. M. yyyy")
    : `${formatInTimeZone(new Date(start), REPORT_TIME_ZONE, "d. M.")} – ${formatInTimeZone(fromZonedTime(`${shiftDay(endDay, -1)}T12:00:00`, REPORT_TIME_ZONE), REPORT_TIME_ZONE, "d. M. yyyy")}`;
  return { start, end, startDay, endDay, label };
}

export function scheduledReportModes(now = new Date()): ReportMode[] {
  if (formatInTimeZone(now, REPORT_TIME_ZONE, "H") !== "7") return [];
  return formatInTimeZone(now, REPORT_TIME_ZONE, "i") === "1" ? ["daily", "weekly"] : ["daily"];
}

export function isDealInManagerScope(deal: { owner_id: string | null }, scope: "sales" | "leadership", teamIds: ReadonlySet<string>): boolean {
  return scope === "leadership" || (deal.owner_id !== null && teamIds.has(deal.owner_id));
}

export function reportCase(deal: ReportDeal, now = new Date()) {
  return {
    id: deal.id,
    label: `${deal.client_name || deal.title || "Bez jména"} · ${deal.vehicle || "Vůz neuveden"}`,
    ownerName: deal.owner_name || "Nepřiřazeno",
    summary: deal.ai_summary || "",
    reasons: attentionReasons(deal, now).map((reason) => ATTENTION_LABEL[reason]),
    followUp: deal.follow_up_at ? formatInTimeZone(new Date(deal.follow_up_at), REPORT_TIME_ZONE, "d. M. yyyy H:mm") : "Nenaplánován",
  };
}

export function buildManagerReport(deals: ReportDeal[], history: ReportStageChange[], mode: ReportMode, now = new Date()) {
  const window = reportWindow(mode, now);
  const within = (timestamp: string) => Date.parse(timestamp) >= Date.parse(window.start) && Date.parse(timestamp) < Date.parse(window.end);
  const ids = new Set(deals.map((deal) => deal.id));
  const changes = history.filter((change) => ids.has(change.deal_id) && change.from_stage !== null && within(change.changed_at));
  const newDeals = deals.filter((deal) => within(deal.created_at));
  const finalStages = new Map<string, ReportStageChange>();
  for (const change of [...changes].sort((a, b) => a.changed_at.localeCompare(b.changed_at))) finalStages.set(change.deal_id, change);
  const won = [...finalStages.values()].filter((change) => change.to_stage === "won");
  const lost = [...finalStages.values()].filter((change) => change.to_stage === "lost");
  const attention = deals.filter((deal) => attentionReasons(deal, now).length > 0);
  const ownerNames = [...new Set(deals.map((deal) => deal.owner_name || "Nepřiřazeno"))];
  const sellers = ownerNames.map((name) => {
    const sellerDeals = deals.filter((deal) => (deal.owner_name || "Nepřiřazeno") === name);
    const sellerIds = new Set(sellerDeals.map((deal) => deal.id));
    return {
      name,
      newCases: newDeals.filter((deal) => sellerIds.has(deal.id)).length,
      stageChanges: changes.filter((change) => sellerIds.has(change.deal_id)).length,
      won: won.filter((change) => sellerIds.has(change.deal_id)).length,
      lost: lost.filter((change) => sellerIds.has(change.deal_id)).length,
      attention: attention.filter((deal) => sellerIds.has(deal.id)).length,
    };
  }).filter((seller) => seller.newCases + seller.stageChanges + seller.attention > 0);
  return {
    mode,
    periodLabel: window.label,
    newCases: newDeals.length,
    stageChanges: changes.length,
    won: won.length,
    lost: lost.length,
    openCases: deals.filter((deal) => deal.stage !== "won" && deal.stage !== "lost").length,
    attentionCount: attention.length,
    sellers,
    newDeals: newDeals.slice(0, 20).map((deal) => reportCase(deal, now)),
    attention: attention.slice(0, 20).map((deal) => reportCase(deal, now)),
    changes: changes.slice(0, 20).map((change) => ({ ...change, label: reportCase(deals.find((deal) => deal.id === change.deal_id) ?? { id:change.deal_id, title:"Obchodní případ", owner_id:null, ai_summary:null, stage:change.to_stage, vehicle:null, owner_name:null, created_at:change.changed_at }, now).label })),
  };
}

export type ManagerReportData = ReturnType<typeof buildManagerReport>;
export type ManagerReportCase = ReturnType<typeof reportCase>;