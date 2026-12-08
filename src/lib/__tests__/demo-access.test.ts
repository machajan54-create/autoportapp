import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ handler: (handler: () => Promise<never>) => handler }),
}));
const privilegedAccess = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client.server", () => {
  privilegedAccess();
  throw new Error("Demo nesmí používat správu účtů.");
});
import { ensureDemoUser } from "../demo.functions";

describe("Public administrator demo", () => {
  it("rejects legacy public login without loading privileged account access", async () => {
    await expect(ensureDemoUser()).rejects.toThrow();
    expect(privilegedAccess).not.toHaveBeenCalled();
  });
});
