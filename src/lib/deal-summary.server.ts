import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";

const LABELS: Record<string, string> = { lead: "Lead", contacted: "Kontaktován", offer: "Nabídka", won: "Vyhráno", lost: "Ztraceno" };

/** Generates a short Czech summary (customer, car, next step) and stores it on the deal. */
export async function summarizeDealById(id: string): Promise<{ ok: true; summary: string } | { ok: false; error: string }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: d } = await supabaseAdmin.from("deals").select("*").eq("id", id).maybeSingle();
  if (!d) return { ok: false, error: "Případ nenalezen" };
  const facts = [
    `Zákazník: ${d.client_name || "neuvedeno"}`,
    `Kontakt: ${d.contact || "neuvedeno"}`,
    `Vůz: ${d.vehicle || "neuvedeno"} (${d.deal_type === "used" ? "ojetý" : d.deal_type === "demo" ? "předváděcí" : "nový"})`,
    `Fáze: ${LABELS[d.stage] ?? d.stage}`,
    d.trade_in_vehicle ? `Vůz na protiúčet: ${d.trade_in_vehicle}` : "",
    d.financing ? `Financování: ${d.financing}` : "",
    d.test_drive_at ? `Zkušební jízda: ${new Date(d.test_drive_at).toLocaleString("cs-CZ", { timeZone: "Europe/Prague" })}` : "",
    d.follow_up_at ? `Follow-up: ${new Date(d.follow_up_at).toLocaleString("cs-CZ", { timeZone: "Europe/Prague" })}` : "",
    d.expected_close_date ? `Předpokládané předání: ${d.expected_close_date}` : "",
    `Prodejce: ${d.owner_name || "neuvedeno"}`,
    d.notes ? `Poznámky:\n${String(d.notes).slice(0, 2500)}` : "",
  ].filter(Boolean).join("\n");
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions:
        "Jsi asistent prodejce aut v autosalonu. Napiš česky stručné shrnutí obchodního případu přesně ve třech řádcích bez úvodu: " +
        "'Zákazník: …', 'Vůz: …', 'Další krok: …'. Každý řádek max. 25 slov. Vycházej jen z uvedených údajů, nic si nevymýšlej; " +
        "když údaj chybí, napiš to. Další krok navrhni konkrétně (např. zavolat, domluvit zkušební jízdu, poslat nabídku).",
      input: facts,
    });
    let text = "";
    for await (const ev of stream) {
      if (ev.type === "response.output_text.delta") text += ev.delta;
    }
    const summary = text.trim().slice(0, 1500);
    if (!summary) return { ok: false, error: "AI nevrátila žádné shrnutí" };
    await supabaseAdmin.from("deals").update({ ai_summary: summary, ai_summary_at: new Date().toISOString() }).eq("id", id);
    return { ok: true, summary };
  } catch (e) {
    console.error("[deal-summary]", e instanceof GatewayError ? { code: e.code, ids: e.ids } : e);
    if (e instanceof GatewayError && e.code === "payment_required") return { ok: false, error: "Došel kredit pro AI." };
    if (e instanceof GatewayError && e.code === "rate_limited") return { ok: false, error: "AI je teď přetížená, zkuste to za chvíli." };
    return { ok: false, error: "Shrnutí se nepodařilo vytvořit." };
  }
}
