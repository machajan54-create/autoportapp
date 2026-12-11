import { describe, expect, it } from "vitest";
import { canSeeTeamReports, parseWorkReport, workReportStats, workItemInput, workDateInput, type WorkEntry } from "@/lib/work-report";

const sample = `Podklady Intercars – 25 min
Nabijení předávačka – 5 min
Zahrada + Sklad – 20 min
Předávačka – 5 min
C3 Aircross podklady – 25 min
FA – 15 min
Provident – 45 min
Servis Marcela zakázka – 10 min
Sklad info pneu – 5 min
Registrace vozidel – 15 min
Podklady – 60 min
Intercars – 10 min
Připravení podkladů C4 – 20 min
Zajištění zakázak s Marcelou – 10 min
C5 Aircross podklady – 25 min
Přeparkování aut Tiger – 40 min
Přeparkování a nabití aut – 15 min
Raiffeisen podklady – 15 min
Obálka pošta – 5 min
Další obálka pošta – 5 min
Zavření předávačky – 5 min`;
const rows: WorkEntry[] = parseWorkReport(sample).map((item, index) => ({ ...item, id: String(index), user_id: "employee", work_date: "2026-12-11", created_at: "2026-12-11T09:00:00Z" }));
describe("Pracovní report", () => {
  it("převezme všech 21 činností z dodaného seznamu beze změny času", () => {
    expect(parseWorkReport(sample)).toHaveLength(21);
    expect(parseWorkReport(sample)[0]).toEqual({ activity: "Podklady Intercars", minutes: 25 });
    expect(parseWorkReport(sample)[20]).toEqual({ activity: "Zavření předávačky", minutes: 5 });
  });
  it("dashboard sečte dodaný pracovní den na 380 minut", () => {
    const stats = workReportStats(rows);
    expect(stats.minutes).toBe(380);
    expect(stats.daily).toEqual([{ name: "2026-12-11", minutes: 380, count: 21 }]);
  });
  it("reporty počítá zvlášť podle dne a zaměstnance", () => {
    const first = rows[0];
    if (!first) throw new Error("Chybí testovací položka");
    expect(workReportStats([first, { ...first, id: "other", user_id: "second" }, { ...first, id: "tomorrow", work_date: "2026-12-12" }]).reportCount).toBe(3);
  });
  it("nepřeskočí chybně zadaný řádek", () => {
    expect(() => parseWorkReport("Podklady – 25 min\nNabíjení auta")).toThrow("Řádek 2");
  });
  it("nezapisuje nulový nebo necelý čas", () => {
    expect(workItemInput.safeParse({ activity: "Podklady", minutes: 0 }).success).toBe(false);
    expect(workItemInput.safeParse({ activity: "Podklady", minutes: 1.5 }).success).toBe(false);
  });
  it("reporty celého týmu vidí administrátor i vedoucí oddělení", () => {
    expect(canSeeTeamReports({ isAdmin: false, isDepartmentHead: true })).toBe(true);
    expect(canSeeTeamReports({ isAdmin: true, isDepartmentHead: false })).toBe(true);
    expect(canSeeTeamReports({ isAdmin: false, isDepartmentHead: false })).toBe(false);
  });
  it("odmítne neexistující datum", () => {
    expect(workDateInput.safeParse("2027-02-29").success).toBe(false);
    expect(workDateInput.safeParse("2028-02-29").success).toBe(true);
  });
});