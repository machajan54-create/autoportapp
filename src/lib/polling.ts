// Shared cadence for recurring authenticated administration reads.
// Initial reads and mutation-triggered invalidations remain immediate.
export const ADMIN_REFETCH_INTERVAL_MS = 60 * 60 * 1000;