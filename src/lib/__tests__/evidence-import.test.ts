import { describe, expect, it } from "vitest";
import { evidenceIdentity, parseEvidenceDate, parseEvidencePaste } from "../evidence-import";

describe("Evidence import", () => {
  it("uses the confirmed year 2026 for day and month dates", () => {
    expect(parseEvidenceDate("10.12.",2026)).toBe("2026-12-10");
    expect(parseEvidenceDate("28.3.",2026)).toBe("2026-03-28");
  });
  it("keeps a month-only term instead of inventing an exact date", () => {
    const row=parseEvidencePaste("Schindler\tC3 Aircross PLUS\tTT190476\tbřezen\t\tHA\tCT6353\tpředání leden\t",2026).rows[0];
    expect(row?.den).toBeNull();
    expect(row?.termin_text).toBe("březen");
  });
  it("retains separate notes and montage specifications", () => {
    const row=parseEvidencePaste("Aramark\tJumper\tTG069198\t7.12.\t12.00\tHA\tCT6499\tNA ZAHRADĚ\tPOLEPY A VÝDŘEVA OK",2026).rows[0];
    expect(row?.hodina).toBe("12:00");
    expect(row?.poznamka).toBe("NA ZAHRADĚ");
    expect(row?.montaze).toBe("POLEPY A VÝDŘEVA OK");
  });
  it("deduplicates repeated VIS without discarding different cars for the same client", () => {
    const parsed=parseEvidencePaste("Provident\tC3\tTT277712\t\t\tHA\tCT6494\nProvident\tC3\ttt277712\t\t\tHA\tCT6494\nProvident\tC3\tTT277692\t\t\tHA\tCT6487",2026);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.duplicates).toBe(1);
    expect(evidenceIdentity({klient:"X",vozidlo:"Y",vis:" tt277712 "})).toBe("vis:TT277712");
  });
  it("does not turn an invalid date into another calendar day", () => {
    expect(parseEvidenceDate("31.2.",2026)).toBeNull();
  });
});