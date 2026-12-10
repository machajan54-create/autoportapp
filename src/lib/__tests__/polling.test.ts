import { environmentManager, QueryClient, QueryObserver } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { ADMIN_REFETCH_INTERVAL_MS } from "@/lib/polling";

describe("pravidelné obnovování administrace", () => {
  it("používá interval přesně 60 minut", () => {
    expect(ADMIN_REFETCH_INTERVAL_MS).toBe(3_600_000);
  });

  it("načte data hned, další kontrolu provede až po 60 minutách a umožní okamžitou obnovu po změně", async () => {
    vi.useFakeTimers();
    const wasServer = environmentManager.isServer();
    environmentManager.setIsServer(() => false);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const fetchData = vi.fn(async () => ({ count: 1 }));
    const observer = new QueryObserver(client, {
      queryKey: ["hourly-administration"],
      queryFn: fetchData,
      refetchInterval: ADMIN_REFETCH_INTERVAL_MS,
      refetchIntervalInBackground: true,
    });
    const unsubscribe = observer.subscribe(() => {});
    try {
      await vi.advanceTimersByTimeAsync(0);
      expect(fetchData).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(3_599_999);
      expect(fetchData).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchData).toHaveBeenCalledTimes(2);
      await client.invalidateQueries({ queryKey: ["hourly-administration"] });
      expect(fetchData).toHaveBeenCalledTimes(3);
    } finally {
      unsubscribe();
      client.clear();
      environmentManager.setIsServer(() => wasServer);
      vi.useRealTimers();
    }
  });
});