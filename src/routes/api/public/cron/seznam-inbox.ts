import { createFileRoute } from "@tanstack/react-router";
import { requireCronAuth } from "@/lib/cron-auth.server";

// Polls the Seznam Profi CRM mailbox (offers sent with it in Bcc) and turns new mail into deals.
export const Route = createFileRoute("/api/public/cron/seznam-inbox")({
  server: { handlers: { POST: handle, GET: handle } },
});

async function handle({ request }: { request: Request }) {
  const unauthorized = await requireCronAuth(request);
  if (unauthorized) return unauthorized;
  const user = process.env.SEZNAM_IMAP_USER;
  const password = process.env.SEZNAM_IMAP_PASSWORD;
  if (!user || !password) return Response.json({ ok: false, error: "Schránka není nastavená" }, { status: 503 });
  try {
    const { processUnread } = await import("@/lib/imap.server");
    const { processInboundMail } = await import("@/lib/inbound-email.server");
    const { normalizeInbound } = await import("@/lib/inbound-email");
    const PostalMime = (await import("postal-mime")).default;
    const results: string[] = [];
    const count = await processUnread({
      host: "imap.seznam.cz",
      port: 993,
      user,
      password,
      max: 25,
      handle: async (raw) => {
        const m = await PostalMime.parse(raw);
        const fmt = (a?: { address?: string; name?: string }[]) =>
          (a ?? []).filter((x) => x.address).map((x) => ({ email: x.address!, name: x.name || null }));
        const mail = normalizeInbound({
          from: m.from?.address ? [{ email: m.from.address, name: m.from.name }] : undefined,
          to: fmt(m.to as never),
          cc: fmt(m.cc as never),
          subject: m.subject ?? "",
          text: m.text ?? "",
        });
        if (!mail) return void results.push("ignored");
        const r = await processInboundMail(mail, user);
        results.push(r.status);
      },
    });
    return Response.json({ ok: true, count, results });
  } catch (e) {
    console.error("[seznam-inbox]", e);
    return Response.json({ ok: false, error: "Načtení schránky selhalo" }, { status: 500 });
  }
}
