import { describe, expect, it } from "vitest";
import { nakup, summarize, zisk, ziskSBonusem, sumExtras, groupStats, monthlyStats, profitYears, type ProfitSale } from "@/lib/zisky";

const base: ProfitSale = {
  id: "1", year: 2026, month: 1, poradi: 1, counts: true, ddg: false, prihlaseno: true, reg_month: 1,
  model: "C3 AirCross", vis: "ST282647", prodejce: "Lenka", zakaznik: "Hercová Slivková",
  faktura: 508454, participace: 43140, prodej: 470661, naklady: 3264, dobropisy: 12000,
  nenarokove: 700, kanal: null, sleva: null, leasing: null, gap: null, provize: null,
  bonus: null, doplnkove: null, poznamka: null,
};

describe("zisky", () => {
  it("nákup je faktura minus participace", () => {
    expect(nakup(base)).toBe(465314);
  });
  it("zisk odpovídá vzorci z Excelu (leden, Hercová Slivková)", () => {
    expect(zisk(base)).toBe(14783);
  });
  it("provize se přičítá k zisku, bonus jen k zisku s bonusem", () => {
    const s = { ...base, provize: 5000, bonus: 2000 };
    expect(zisk(s)).toBe(19783);
    expect(ziskSBonusem(s)).toBe(21783);
  });
  it("do plnění cíle se nepočítají vozy označené NE", () => {
    const r = summarize([base, { ...base, id: "2", counts: false }], 4);
    expect(r.kusy).toBe(1);
    expect(r.plneni).toBe(0.25);
    expect(r.zbyva).toBe(3);
  });
  it("bonusy a příspěvky se sčítají za vybraný měsíc nebo celý rok, nezávisle na vozech", () => {
    const ex = [
      { id: "a", year: 2026, month: 1, kind: "bonus_mesicni" as const, amount: 10000, poznamka: null },
      { id: "b", year: 2026, month: 2, kind: "prispevek_asistent" as const, amount: 5000, poznamka: null },
    ];
    expect(sumExtras(ex, 1)).toBe(10000);
    expect(sumExtras(ex, null)).toBe(15000);
  });
  it("statistiky po skupinách počítají kusy, zisk a průměr", () => {
    const g = groupStats([{ ...base, model: "C4" }, { ...base, model: "C4" }, { ...base, model: null }], "model");
    expect(g[0]).toMatchObject({ name: "C4", kusy: 2, prumer: zisk(base) });
    expect(g[1]!.name).toBe("Neuvedeno");
  });
  it("měsíční statistika počítá do kusů jen započítané vozy", () => {
    const m = monthlyStats([base, { ...base, counts: false }], { 1: 20 }, []);
    expect(m[0]).toMatchObject({ kusy: 1, cil: 20 });
  });
  it("přepínač roků nabídne roky s daty i aktuální rok, od nejnovějšího", () => {
    expect(profitYears([2026, 2026, 2027], 2027)).toEqual([2027, 2026]);
  });
  it("nabídne aktuální rok, i když zatím nemá žádná data", () => {
    expect(profitYears([], 2027)).toEqual([2027]);
  });
  it("přehlédne neplatné roky", () => {
    expect(profitYears([null, undefined, 1999, 2101, 2026.5, 2026], 2027)).toEqual([2027, 2026]);
  });
});
