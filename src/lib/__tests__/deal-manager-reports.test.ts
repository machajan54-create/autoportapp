import { describe, expect, it } from "vitest";
import { buildManagerReport, isDealInManagerScope, reportWindow, scheduledReportModes, type ReportDeal } from "../deal-manager-reports";

const base: ReportDeal = { id:"one", owner_id:"seller", owner_name:"Lukáš", client_name:"Klient", vehicle:"Citroën C3", stage:"lead", created_at:"2026-12-07T12:00:00Z", follow_up_at:"2026-12-10T09:00:00Z", ai_summary:null };

describe("reporty pro vedoucí", () => {
  it("denní report zahrnuje celý předchozí český den", () => {
    expect(reportWindow("daily", new Date("2026-12-08T18:25:00Z"))).toMatchObject({ start:"2026-12-06T23:00:00.000Z", end:"2026-12-07T23:00:00.000Z" });
  });
  it("týdenní report je předchozí dokončené pondělí až neděle", () => {
    expect(reportWindow("weekly", new Date("2026-12-08T18:25:00Z"))).toMatchObject({ startDay:"2026-11-30", endDay:"2026-12-07" });
  });
  it("denní okno respektuje změnu letního času", () => {
    const {start,end} = reportWindow("daily", new Date("2026-03-30T06:00:00Z"));
    expect(start).toBe("2026-03-28T23:00:00.000Z");
    expect(end).toBe("2026-03-29T22:00:00.000Z");
    expect((Date.parse(end)-Date.parse(start))/3600000).toBe(23);
  });
  it("reporty se posílají v 7 českého času, týdenní jen v pondělí", () => {
    expect(scheduledReportModes(new Date("2026-12-07T06:17:00Z"))).toEqual(["daily","weekly"]);
    expect(scheduledReportModes(new Date("2026-12-08T06:17:00Z"))).toEqual(["daily"]);
    expect(scheduledReportModes(new Date("2026-07-06T05:17:00Z"))).toEqual(["daily","weekly"]);
    expect(scheduledReportModes(new Date("2026-12-08T05:17:00Z"))).toEqual([]);
  });
  it("Klára vidí jen obchodní oddělení, Patrik všechny případy", () => {
    const team = new Set(["seller"]);
    expect(isDealInManagerScope(base,"sales",team)).toBe(true);
    expect(isDealInManagerScope({owner_id:"other"},"sales",team)).toBe(false);
    expect(isDealInManagerScope({owner_id:null},"sales",team)).toBe(false);
    expect(isDealInManagerScope({owner_id:"other"},"leadership",team)).toBe(true);
  });
  it("práci počítá ze změn fází, nikoliv z automatických AI úprav", () => {
    const report = buildManagerReport([base],[],"daily",new Date("2026-12-08T06:17:00Z"));
    expect(report.newCases).toBe(1);
    expect(report.stageChanges).toBe(0);
    expect(report.sellers[0]?.stageChanges).toBe(0);
  });
  it("nepočítá počáteční fázi jako změnu a respektuje hranici období", () => {
    const report = buildManagerReport([base],[
      {deal_id:"one",from_stage:null,to_stage:"lead",changed_at:base.created_at,changed_by_name:"Lukáš"},
      {deal_id:"one",from_stage:"lead",to_stage:"won",changed_at:"2026-12-07T14:00:00Z",changed_by_name:"Lukáš"},
      {deal_id:"one",from_stage:"won",to_stage:"lost",changed_at:"2026-12-07T23:00:00.000Z",changed_by_name:"Lukáš"},
    ],"daily",new Date("2026-12-08T06:17:00Z"));
    expect(report.stageChanges).toBe(1);
    expect(report.won).toBe(1);
    expect(report.lost).toBe(0);
  });
});