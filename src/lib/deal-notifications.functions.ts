import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { buildDealNotifications, canReceiveDealNotifications } from "./deal-notifications";

export const getDealNotifications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ since: z.string().datetime({ offset: true }) }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const [roles, profile, modules] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", userId),
      supabase.from("profiles").select("approved,department,is_department_head").eq("id", userId).maybeSingle(),
      supabase.from("user_modules").select("module").eq("user_id", userId).eq("module", "deals"),
    ]);
    if (roles.error || profile.error || modules.error) throw new Error("Nepodařilo se ověřit přístup k upozorněním na obchodní případy.");
    if (!canReceiveDealNotifications({
      isAdmin: roles.data?.some((role) => role.role === "admin") ?? false,
      approved: profile.data?.approved ?? false,
      isDepartmentHead: profile.data?.is_department_head ?? false,
      department: profile.data?.department ?? null,
      hasDealsModule: (modules.data?.length ?? 0) > 0,
    })) return { items: [] };

    // The supervisor SELECT policy scopes these reads to the caller's team.
    const { data: rows, error } = await supabase.from("deals")
      .select("id,title,client_name,vehicle,owner_name,stage,created_at,stage_changed_at,follow_up_at")
      .or(`created_at.gt.${data.since},stage.not.in.(won,lost)`)
      .order("created_at", { ascending: false });
    if (error) throw new Error("Nepodařilo se načíst upozornění na obchodní případy.");
    return { items: buildDealNotifications(rows ?? [], data.since) };
  });