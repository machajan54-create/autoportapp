export type DealStatRow = {
  id?: string;
  title?: string;
  client_name?: string | null;
  stage: string;
  vehicle: string | null;
  deal_type?: string | null;
  owner_name: string | null;
  created_at: string;
  stage_changed_at?: string | null;
  follow_up_at?: string | null;
  test_drive_at?: string | null;
  lost_reason?: string | null;
};

const isOpen = (s: string) => s !== "won" && s !== "lost";

/** Míra úspěšnosti = vyhrané / (vyhrané + ztracené), v procentech, zaokrouhleno. */
export function winRate(rows: DealStatRow[]): number | null {
  const won = rows.filter((r) => r.stage === "won").length;
  const lost = rows.filter((r) => r.stage === "lost").length;
  if (won + lost === 0) return null;
  return Math.round((won / (won + lost)) * 100);
}

export function computeDealStats(rows: DealStatRow[], now: Date = new Date()) {
  const nowMs = now.getTime();
  const weekMs = 7 * 86400_000;
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const count = <K extends string>(key: (r: DealStatRow) => K) => {
    const m = new Map<K, number>();
    for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const byVehicle = new Map<string, { open: number; won: number; lost: number }>();
  for (const r of rows) {
    const k = r.vehicle || "Neuvedeno";
    const e = byVehicle.get(k) ?? { open: 0, won: 0, lost: 0 };
    if (r.stage === "won") e.won++;
    else if (r.stage === "lost") e.lost++;
    else e.open++;
    byVehicle.set(k, e);
  }
  const byOwner = new Map<string, { open: number; won: number; lost: number }>();
  for (const r of rows) {
    const k = r.owner_name || "Nepřiřazeno";
    const e = byOwner.get(k) ?? { open: 0, won: 0, lost: 0 };
    if (r.stage === "won") e.won++;
    else if (r.stage === "lost") e.lost++;
    else e.open++;
    byOwner.set(k, e);
  }
  const ts = (v?: string | null) => (v ? new Date(v).getTime() : NaN);
  return {
    open: rows.filter((r) => isOpen(r.stage)).length,
    wonThisMonth: rows.filter(
      (r) => r.stage === "won" && ts(r.stage_changed_at ?? r.created_at) >= monthStart,
    ).length,
    newThisMonth: rows.filter((r) => ts(r.created_at) >= monthStart).length,
    winRate: winRate(rows),
    overdueFollowUps: rows.filter((r) => isOpen(r.stage) && ts(r.follow_up_at) < nowMs).length,
    testDrivesNext7: rows.filter((r) => {
      const t = ts(r.test_drive_at);
      return t >= nowMs && t < nowMs + weekMs;
    }).length,
    byStage: count((r) => r.stage),
    byType: count((r) => r.deal_type || "new"),
    byVehicle: [...byVehicle.entries()].sort(
      (a, b) => b[1].open + b[1].won - (a[1].open + a[1].won),
    ),
    byOwner: [...byOwner.entries()].sort((a, b) => b[1].won - a[1].won || b[1].open - a[1].open),
    lostReasons: count((r) => (r.stage === "lost" ? r.lost_reason || "Neuvedeno" : "")).filter(
      ([k]) => k !== "",
    ),
  };
}

export const STALE_DAYS = 14;

export type AttentionReason = "overdue" | "stale" | "no_followup";
export const ATTENTION_LABEL: Record<AttentionReason, string> = {
  overdue: "Follow-up po termínu",
  stale: `Beze změny déle než ${STALE_DAYS} dní`,
  no_followup: "Bez naplánovaného follow-upu",
};

/** Důvody, proč otevřený případ potřebuje pozornost vedoucího. Uzavřené případy nikdy. */
export function attentionReasons(r: DealStatRow, now: Date = new Date()): AttentionReason[] {
  if (r.stage === "won" || r.stage === "lost") return [];
  const out: AttentionReason[] = [];
  const nowMs = now.getTime();
  const fu = r.follow_up_at ? new Date(r.follow_up_at).getTime() : NaN;
  if (Number.isFinite(fu) && fu < nowMs) out.push("overdue");
  if (!r.follow_up_at) out.push("no_followup");
  const since = new Date(r.stage_changed_at ?? r.created_at).getTime();
  if (nowMs - since > STALE_DAYS * 86400_000) out.push("stale");
  return out;
}

export function ownerControl(rows: DealStatRow[], now: Date = new Date()) {
  const m = new Map<string, { open: number; won: number; lost: number; overdue: number; stale: number; noFollowUp: number }>();
  for (const r of rows) {
    const k = r.owner_name || "Nepřiřazeno";
    const e = m.get(k) ?? { open: 0, won: 0, lost: 0, overdue: 0, stale: 0, noFollowUp: 0 };
    if (r.stage === "won") e.won++;
    else if (r.stage === "lost") e.lost++;
    else e.open++;
    const a = attentionReasons(r, now);
    if (a.includes("overdue")) e.overdue++;
    if (a.includes("stale")) e.stale++;
    if (a.includes("no_followup")) e.noFollowUp++;
    m.set(k, e);
  }
  return [...m.entries()].sort((a, b) => b[1].overdue + b[1].stale - (a[1].overdue + a[1].stale));
}
