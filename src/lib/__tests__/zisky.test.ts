import { describe, expect, it } from "vitest";
import { nakup, summarize, zisk, ziskSBonusem, type ProfitSale } from "@/lib/zisky";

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
  it("měsíční a mimořádné bonusy i příspěvek na asistenta se přičítají jen k zisku s bonusem", () => {
    const s = { ...base, bonus: 1000, bonus_mesicni: 2000, bonus_mimoradny: 3000, prispevek_asistent: 4000 };
    expect(ziskSBonusem(s) - zisk(s)).toBe(10000);
  });
});
