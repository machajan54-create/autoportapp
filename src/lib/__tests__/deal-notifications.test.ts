import { describe, expect, it } from "vitest";
import { buildDealNotifications, canReceiveDealNotifications } from "../deal-notifications";

const now = new Date("2026-12-08T18:19:00Z");
const since = "2026-12-08T00:00:00Z";
const base = { id: "deal-1", client_name: "Zákazník", vehicle: "Citroën C3", owner_name: "Lukáš", stage: "lead", created_at: "2026-12-08T12:00:00Z", follow_up_at: "2026-12-10T09:00:00Z" };

describe("upozornění na obchodní případy", () => {
  it("upozorní na každý nový případ od poslední kontroly", () => {
    const notifications = buildDealNotifications([base, { ...base, id: "old", created_at: since }], since, now);
    expect(notifications.map((item) => item.key)).toEqual([`deal-new-deal-1-${base.created_at}`]);
  });
  it("upozorní na prošlý follow-up", () => {
    const notifications = buildDealNotifications([{ ...base, created_at: since, follow_up_at: "2026-12-08T09:00:00Z" }], since, now);
    expect(notifications).toHaveLength(1);
    expect(notifications[0]?.tone).toBe("danger");
    expect(notifications[0]?.key).toContain("overdue");
  });
  it("upozorní na chybějící follow-up", () => {
    const notifications = buildDealNotifications([{ ...base, created_at: since, follow_up_at: null }], since, now);
    expect(notifications).toHaveLength(1);
    expect(notifications[0]?.key).toContain("no_followup");
  });
  it("upozorní na případ bez změny déle než 14 dní", () => {
    const notifications = buildDealNotifications([{ ...base, created_at: "2026-11-01T00:00:00Z", stage_changed_at: "2026-11-23T18:19:00Z" }], since, now);
    expect(notifications).toHaveLength(1);
    expect(notifications[0]?.key).toContain("stale");
  });
  it("uzavřené případy nepotřebují pozornost", () => {
    expect(buildDealNotifications(["won", "lost"].map((stage) => ({ ...base, stage, created_at: since, follow_up_at: null })), since, now)).toEqual([]);
  });
  it("potvrzené varování se obnoví další den, ne při každém načtení", () => {
    const rows = [{ ...base, created_at: since, follow_up_at: null }];
    const first = buildDealNotifications(rows, since, now)[0]?.key;
    expect(buildDealNotifications(rows, since, new Date("2026-12-08T18:20:00Z"))[0]?.key).toBe(first);
    expect(buildDealNotifications(rows, since, new Date("2026-12-09T18:19:00Z"))[0]?.key).not.toBe(first);
  });
  it("upozornění dostává pouze správce nebo schválený vedoucí s přístupem k případům", () => {
    const access = { isAdmin: false, approved: true, isDepartmentHead: true, department: "obchod", hasDealsModule: true };
    expect(canReceiveDealNotifications(access)).toBe(true);
    expect(canReceiveDealNotifications({ ...access, isDepartmentHead: false })).toBe(false);
    expect(canReceiveDealNotifications({ ...access, approved: false })).toBe(false);
    expect(canReceiveDealNotifications({ ...access, hasDealsModule: false })).toBe(false);
    expect(canReceiveDealNotifications({ ...access, department: null })).toBe(false);
    expect(canReceiveDealNotifications({ ...access, isAdmin: true, isDepartmentHead: false })).toBe(true);
  });
});