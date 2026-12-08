import { followUpDate, pickClient, type InboundEmail } from "@/lib/inbound-email";

export type ProcessResult =
  | { status: "created"; id: string }
  | { status: "updated"; id: string }
  | { status: "ignored"; reason: string }
  | { status: "error"; reason: string };

/** Creates or updates a deal from an offer e-mail sent by an employee (CRM address in Bcc/Cc). */
export async function processInboundMail(mail: InboundEmail, inboxEmail?: string): Promise<ProcessResult> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: profiles } = await supabaseAdmin.from("profiles").select("id,email,full_name");
  const internal = new Set((profiles ?? []).map((p) => (p.email ?? "").toLowerCase()).filter(Boolean));
  if (inboxEmail) internal.add(inboxEmail.toLowerCase());
  const owner = (profiles ?? []).find((p) => (p.email ?? "").toLowerCase() === mail.from.email);
  if (!owner) return { status: "ignored", reason: "odesílatel není zaměstnanec" };

  const client = pickClient(mail, internal, "autoport-app.cz");
  if (!client) return { status: "ignored", reason: "nenalezen klient" };

  const followUp = followUpDate(new Date()).toISOString();
  const stamp = new Date().toLocaleDateString("cs-CZ", { timeZone: "Europe/Prague" });
  const noteLine = `[${stamp}] E-mail: ${mail.subject || "(bez předmětu)"}`;

  const { data: existing } = await supabaseAdmin
    .from("deals")
    .select("id,notes,stage")
    .ilike("contact", `%${client.email}%`)
    .not("stage", "in", "(won,lost)")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing) {
    await supabaseAdmin
      .from("deals")
      .update({
        follow_up_at: followUp,
        follow_up_notified_at: null,
        notes: [existing.notes, noteLine].filter(Boolean).join("\n"),
      })
      .eq("id", existing.id);
    return { status: "updated", id: existing.id };
  }

  const { data: row, error } = await supabaseAdmin
    .from("deals")
    .insert({
      title: mail.subject || `Nabídka – ${client.name || client.email}`,
      client_name: client.name || null,
      contact: client.email,
      stage: "lead",
      notes: [noteLine, mail.text.slice(0, 1500)].filter(Boolean).join("\n\n"),
      follow_up_at: followUp,
      owner_id: owner.id,
      owner_name: owner.full_name || owner.email,
    })
    .select("id")
    .single();
  if (error) return { status: "error", reason: error.message };
  const { summarizeDealById } = await import("@/lib/deal-summary.server");
  await summarizeDealById(row.id);
  const { notifyManagersOfNewDeals } = await import("@/lib/deal-manager-email.server");
  await notifyManagersOfNewDeals([row.id]);
  return { status: "created", id: row.id };
}
