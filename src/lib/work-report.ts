import { z } from "zod";

export const workItemInput = z.object({
  activity: z.string().trim().min(1, "Vyplňte činnost.").max(300, "Činnost může mít nejvýše 300 znaků."),
  minutes: z.number().int("Zadejte celé minuty.").min(1, "Zadejte alespoň jednu minutu.").max(1440, "Doba nesmí přesáhnout 24 hodin."),
});
export const workDateInput = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Zadejte platné datum.").refine((value) => {
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, "Zadejte platné datum.");
export type WorkItem = z.infer<typeof workItemInput>;
export type WorkEntry = WorkItem & { id: string; user_id: string; work_date: string; created_at: string };

export function parseWorkReport(text: string): WorkItem[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) throw new Error("Vložte alespoň jednu činnost.");
  return lines.map((line, index) => {
    const match = line.match(/^(.+?)\s*[–—-]\s*(\d+)\s*min\.?\s*$/i);
    if (!match) throw new Error(`Řádek ${index + 1}: použijte formát Činnost – 25 min.`);
    return workItemInput.parse({ activity: match[1], minutes: Number(match[2]) });
  });
}

export function canSeeTeamReports(access: { isAdmin: boolean; isDepartmentHead: boolean }) {
  return access.isAdmin || access.isDepartmentHead;
}
export function workReportStats(rows: WorkEntry[]) {
  const groups = (key: (row: WorkEntry) => string) => {
    const result = new Map<string, { name: string; minutes: number; count: number }>();
    for (const row of rows) {
      const name = key(row);
      const item = result.get(name) ?? { name, minutes: 0, count: 0 };
      item.minutes += row.minutes; item.count += 1; result.set(name, item);
    }
    return [...result.values()];
  };
  return {
    minutes: rows.reduce((sum, row) => sum + row.minutes, 0),
    count: rows.length,
    reportCount: new Set(rows.map((row) => `${row.user_id}:${row.work_date}`)).size,
    daily: groups((row) => row.work_date).sort((a, b) => a.name.localeCompare(b.name)),
    people: groups((row) => row.user_id).sort((a, b) => b.minutes - a.minutes),
    activities: groups((row) => row.activity.trim().toLocaleLowerCase("cs")).sort((a, b) => b.minutes - a.minutes),
  };
}
export function formatWorkMinutes(minutes: number) {
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
export function todayPrague() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Prague" }).format(new Date());
}