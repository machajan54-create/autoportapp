import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canSeeTeamReports, workDateInput, workItemInput, type WorkEntry } from "@/lib/work-report";

const periodInput = z.object({ from: workDateInput, to: workDateInput }).refine(
  ({ from, to }) => from <= to && (Date.parse(to) - Date.parse(from)) / 86400000 <= 366,
  "Vyberte období nejvýše jednoho roku ve správném pořadí.",
);

export const listWorkReports = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => periodInput.parse(input))
  .handler(async ({ context, data }) => {
    const { data: allowed, error: accessError } = await context.supabase.rpc("can_use_work_reports");
    if (accessError || !allowed) throw new Error("Nemáte přístup k Pracovnímu reportu.");
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { data: isDepartmentHead } = await context.supabase.rpc("is_department_head_user", { _uid: context.userId });
    const canSeeTeam = canSeeTeamReports({ isAdmin: !!isAdmin, isDepartmentHead: !!isDepartmentHead });
    const rows: WorkEntry[] = [];
    const people: Record<string, string> = {};
    for (let offset = 0; offset < 50000; offset += 500) {
      const result = await context.supabase.from("work_report_entries")
        .select("id,user_id,work_date,activity,minutes,created_at,profiles(full_name,email)")
        .gte("work_date", data.from).lte("work_date", data.to)
        .order("work_date", { ascending: false }).order("created_at").order("id").range(offset, offset + 499);
      if (result.error) throw new Error("Nepodařilo se načíst pracovní reporty.");
      for (const row of result.data ?? []) {
        people[row.user_id] = row.profiles?.full_name || row.profiles?.email || "Zaměstnanec";
        const { profiles: _profile, ...entry } = row;
        rows.push(entry);
      }
      if ((result.data?.length ?? 0) < 500) return { rows, people, isAdmin: !!isAdmin, canSeeTeam, userId: context.userId };
    }
    throw new Error("Období obsahuje příliš mnoho položek. Zkraťte vybrané období.");
  });

export const saveWorkReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ work_date: workDateInput, items: z.array(workItemInput).min(1).max(100, "Najednou lze uložit nejvýše 100 činností.") }).parse(input))
  .handler(async ({ context, data }) => {
    const { data: rows, error } = await context.supabase.from("work_report_entries")
      .insert(data.items.map((item) => ({ ...item, work_date: data.work_date, user_id: context.userId }))).select("id");
    if (error || rows?.length !== data.items.length) throw new Error("Report se nepodařilo uložit. Zkontrolujte přístup k modulu.");
    return { count: rows.length };
  });

export const updateWorkEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), work_date: workDateInput, item: workItemInput }).parse(input))
  .handler(async ({ context, data }) => {
    const { data: row, error } = await context.supabase.from("work_report_entries")
      .update({ ...data.item, work_date: data.work_date }).eq("id", data.id).eq("user_id", context.userId).select("id").maybeSingle();
    if (error || !row) throw new Error("Položku nelze upravit. Můžete měnit pouze vlastní report.");
    return { id: row.id };
  });

export const deleteWorkEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { data: row, error } = await context.supabase.from("work_report_entries")
      .delete().eq("id", data.id).eq("user_id", context.userId).select("id").maybeSingle();
    if (error || !row) throw new Error("Položku nelze smazat. Můžete měnit pouze vlastní report.");
    return { id: row.id };
  });