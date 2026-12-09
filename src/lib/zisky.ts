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
  provize: number | null;
  bonus: number | null;
  bonus_mesicni?: number | null;
  bonus_mimoradny?: number | null;
  prispevek_asistent?: number | null;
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

/** Zisk včetně bonusů (cílový, měsíční za plnění, mimořádné) a příspěvku na asistenta/ku prodeje. */
export function ziskSBonusem(s: ProfitSale): number {
  return zisk(s) + n(s.bonus) + n(s.bonus_mesicni) + n(s.bonus_mimoradny) + n(s.prispevek_asistent);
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
