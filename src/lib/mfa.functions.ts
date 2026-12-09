import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Dvoufázové ověření se ukládá v ověřovací službě, ne v tabulkách aplikace.
// Vypnout ho cizímu uživateli může jen administrátor, a to přes tuto serverovou
// funkci, která mluví s ověřovací službou privilegovaným serverovým klíčem.
// Klientský účet sám faktor vypne až ve chvíli, kdy je přihlášený s ověřeným kódem.

type Factor = { id?: string };

async function adminHeaders() {
  const base = process.env.SUPABASE_URL ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!base || !key) throw new Error("Backend není nastavený.");
  return {
    base,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    } as Record<string, string>,
  };
}

export const resetUserMfa = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ user_id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: meRoles } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (!meRoles?.some((r) => r.role === "admin")) throw new Error("Forbidden");

    const { base, headers } = await adminHeaders();

    const res = await fetch(`${base}/auth/v1/admin/users/${data.user_id}`, { headers });
    if (!res.ok) throw new Error("Účet se nepodařilo najít.");
    const user = (await res.json()) as { factors?: Factor[] };
    const factors = (user.factors ?? []).filter((f): f is { id: string } => typeof f.id === "string");

    let removed = 0;
    for (const f of factors) {
      const del = await fetch(
        `${base}/auth/v1/admin/users/${data.user_id}/factors/${f.id}`,
        { method: "DELETE", headers },
      );
      if (del.ok) removed += 1;
    }

    const { logEvent } = await import("@/lib/audit.server");
    await logEvent({
      actorId: context.userId,
      actorEmail: context.claims?.email ?? null,
      module: "users",
      action: removed > 0 ? "mfa_reset" : "mfa_reset_noop",
      entityId: data.user_id,
    });

    return { removed, had: factors.length };
  });
