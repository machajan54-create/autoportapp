import { describe, expect, it } from "vitest";
import { EVIDENCE_HANDOVER_PEOPLE, evidenceLocationSchema } from "../evidence-options";

describe("Evidence handover options", () => {
  it("offers the three requested handover people", () => {
    expect([...EVIDENCE_HANDOVER_PEOPLE]).toEqual(["Lenka Márová", "Klára Hanousková", "Lukáš Hykš"]);
  });
  it("accepts only the six requested locations or an unselected value", () => {
    for (const value of ["Kalt", "Zahrada", "OP Tiger", "Dvůr", "Předávací místnost", "Jiné", "", null, undefined]) {
      expect(evidenceLocationSchema.safeParse(value).success).toBe(true);
    }
    expect(evidenceLocationSchema.safeParse("Neexistující lokace").success).toBe(false);
  });
});