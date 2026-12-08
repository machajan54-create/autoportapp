import { describe, it, expect } from "vitest";
import { computeDealStats, winRate } from "../deals-stats";

const base = { vehicle: "Citroën C3", owner_name: "Lukáš", created_at: "2026-12-01T10:00:00Z" };

describe("deals stats", () => {
  it("win rate counts only closed cases", () => {
    expect(winRate([{ ...base, stage: "won" }, { ...base, stage: "lost" }, { ...base, stage: "lead" }])).toBe(50);
    expect(winRate([{ ...base, stage: "lead" }])).toBeNull();
  });
  it("overdue follow-up only for open cases", () => {
    const s = computeDealStats(
      [
        { ...base, stage: "lead", follow_up_at: "2026-12-05T09:00:00Z" },
        { ...base, stage: "won", follow_up_at: "2026-12-05T09:00:00Z" },
      ],
      new Date("2026-12-08T12:00:00Z"),
    );
    expect(s.overdueFollowUps).toBe(1);
    expect(s.open).toBe(1);
  });
});
