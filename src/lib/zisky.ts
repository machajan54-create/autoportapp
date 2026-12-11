export type ProfitSale = {
  id: string;
  year: number;
  month: number;
  poradi: number | null;
  counts: boolean;
  ddg: boolean;
  prihlaseno: boolean | null;
  reg_month: number | null;
  model: string | null;
  vis: string | null;
  prodejce: string | null;
  zakaznik: string | null;
  faktura: number | null;
  participace: number | null;
  prodej: number | null;
  naklady: number | null;
  dobropisy: number | null;
  nenarokove: number | null;
  kanal: string | null;
  sleva: number | null;
  leasing: number | null;
  gap: number | null;
  leasing_spolecnost?: string | null;
  gap_ano?: boolean | null;
  provize: number | null;
  bonus: number | null;
  doplnkove: number | null;
  poznamka: string | null;
};

export const MONTHS_CS = [
  "Leden", "Únor", "Březen", "Duben", "Květen", "Červen",
  "Červenec", "Srpen", "Září", "Říjen", "Listopad", "Prosinec",
];

const n = (v: number | null | undefined) => (typeof v === "number" ? v : 0);

/** Nákup = faktura Citroën − participace (stejně jako v Excelu). */
export function nakup(s: Pick<ProfitSale, "faktura" | "participace">): number {
  return n(s.faktura) - n(s.participace);
}

/** Zisk ze „železa“ = prodej − nákup − náklady + dobropisy + nenárokové + sleva. */
export function ziskZelezo(s: ProfitSale): number {
  return n(s.prodej) - nakup(s) - n(s.naklady) + n(s.dobropisy) + n(s.nenarokove) + n(s.sleva);
}

/** Zisk = zisk ze železa + provize z financování. */
export function zisk(s: ProfitSale): number {
  return ziskZelezo(s) + n(s.provize);
}

/** Zisk včetně cílového bonusu. */
export function ziskSBonusem(s: ProfitSale): number {
  return zisk(s) + n(s.bonus);
}

export type SellerSummary = { prodejce: string; kusy: number; zisk: number; ziskSBonusem: number; doplnkove: number };

export function summarize(sales: ProfitSale[], target: number) {
  const counted = sales.filter((s) => s.counts);
  const sellers = new Map<string, SellerSummary>();
  let total = 0, totalBonus = 0, doplnkove = 0;
  for (const s of sales) {
    const z = zisk(s), zb = ziskSBonusem(s);
    total += z; totalBonus += zb; doplnkove += n(s.doplnkove);
    const key = s.prodejce?.trim() || "Bez prodejce";
    const cur = sellers.get(key) ?? { prodejce: key, kusy: 0, zisk: 0, ziskSBonusem: 0, doplnkove: 0 };
    if (s.counts) cur.kusy += 1;
    cur.zisk += z; cur.ziskSBonusem += zb; cur.doplnkove += n(s.doplnkove);
    sellers.set(key, cur);
  }
  const kusy = counted.length;
  return {
    kusy,
    target,
    plneni: target > 0 ? kusy / target : 0,
    zbyva: Math.max(0, target - kusy),
    zisk: total,
    ziskSBonusem: totalBonus,
    doplnkove,
    prumerZisk: sales.length ? total / sales.length : 0,
    sellers: [...sellers.values()].sort((a, b) => b.kusy - a.kusy),
  };
}

export const czk = (v: number) =>
  new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 }).format(v);

export type ProfitExtraKind = "bonus_mesicni" | "bonus_mimoradny" | "prispevek_asistent";
export const EXTRA_KINDS: { key: ProfitExtraKind; label: string }[] = [
  { key: "bonus_mesicni", label: "Měsíční bonus za plnění" },
  { key: "bonus_mimoradny", label: "Mimořádný bonus" },
  { key: "prispevek_asistent", label: "Příspěvek na asistenta/ku prodeje" },
];
export type ProfitExtra = { id: string; year: number; month: number; kind: ProfitExtraKind; amount: number; poznamka: string | null };

/** Součet samostatných položek (bonusy, příspěvky) za období; nepatří k žádnému vozu. */
export function sumExtras(extras: ProfitExtra[], month: number | null): number {
  return extras.filter((e) => month === null || e.month === month).reduce((a, e) => a + Number(e.amount || 0), 0);
}

export type MonthStat = { month: number; label: string; kusy: number; cil: number; zisk: number; extras: number };

/** Měsíční přehled roku: předané kusy (jen započítané), cíl, zisk vozů vč. bonusu a samostatné položky. */
export function monthlyStats(sales: ProfitSale[], targets: Record<number, number>, extras: ProfitExtra[]): MonthStat[] {
  return MONTHS_CS.map((label, i) => {
    const m = i + 1;
    const ms = sales.filter((s) => s.month === m);
    return {
      month: m, label: label.slice(0, 3), kusy: ms.filter((s) => s.counts).length, cil: targets[m] ?? 0,
      zisk: ms.reduce((a, s) => a + ziskSBonusem(s), 0), extras: sumExtras(extras, m),
    };
  });
}

export type GroupStat = { name: string; kusy: number; zisk: number; prumer: number };

/** Seskupení vozů podle pole (model, kanál) s počtem, ziskem a průměrem na vůz. */
export function groupStats(sales: ProfitSale[], key: "model" | "kanal"): GroupStat[] {
  const map = new Map<string, { kusy: number; zisk: number }>();
  for (const s of sales) {
    const name = s[key]?.trim() || "Neuvedeno";
    const cur = map.get(name) ?? { kusy: 0, zisk: 0 };
    cur.kusy += 1; cur.zisk += zisk(s);
    map.set(name, cur);
  }
  return [...map.entries()].map(([name, v]) => ({ name, ...v, prumer: v.kusy ? v.zisk / v.kusy : 0 })).sort((a, b) => b.kusy - a.kusy);
}

export const LEASING_COMPANIES = ["Essox", "Drivalia", "Arval", "Ayvens", "Business Lease", "Raiffeisenbank", "UniCredit Leasing"] as const;

/** Rok, do kterého se právě zapisuje: aktuální rok podle hodin zařízení. */
export const currentProfitYear = (): number => new Date().getFullYear();

/**
 * Roky pro přepínač v Ziscích: všechny roky, ve kterých už něco je
 * (vozy, cíle, bonusy), plus aktuální rok, aby se dalo zadat i do prázdného.
 * Seřazeno od nejnovějšího.
 */
export function profitYears(available: (number | null | undefined)[], current: number): number[] {
  const years = new Set<number>();
  for (const y of available) {
    if (typeof y === "number" && Number.isInteger(y) && y >= 2000 && y <= 2100) years.add(y);
  }
  years.add(current);
  return [...years].sort((a, b) => b - a);
}
