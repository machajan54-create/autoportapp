import { describe, expect, it } from "vitest";
import { hasSecondFactor, needsSecondFactor } from "@/lib/mfa";

describe("dvoufázové ověření", () => {
  it("požaduje kód, když se uživatel prokázal jen heslem a kód má nastavený", () => {
    expect(needsSecondFactor({ currentLevel: "aal1", nextLevel: "aal2" })).toBe(true);
  });

  it("nevyžaduje kód, když už kód v této session zadal", () => {
    expect(needsSecondFactor({ currentLevel: "aal2", nextLevel: "aal2" })).toBe(false);
  });

  it("nevyžaduje kód u uživatele, který nemá ověření nastavené", () => {
    expect(needsSecondFactor({ currentLevel: "aal1", nextLevel: "aal1" })).toBe(false);
  });

  it("nevyžaduje kód, když úrovně nejsou zjištěné", () => {
    expect(needsSecondFactor(null)).toBe(false);
    expect(needsSecondFactor({})).toBe(false);
  });

  it("pustí uživatele do aplikace až po ověření kódem", () => {
    expect(hasSecondFactor({ currentLevel: "aal2", nextLevel: "aal2" })).toBe(true);
    expect(hasSecondFactor({ currentLevel: "aal1", nextLevel: "aal2" })).toBe(false);
  });
});
