/** Jména autorů pro uživatele s ověřeným přístupem k modulu; cizí profily si sami přečíst nemohou. */
export async function authorNames(ids: Array<string | null>): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => !!id))];
  if (unique.length === 0) return new Map();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("profiles").select("id,full_name,email").in("id", unique);
  if (error) throw new Error("Jména autorů se nepodařilo načíst.");
  return new Map(data.map((p) => [p.id, p.full_name || p.email || "Neznámý"]));
}
