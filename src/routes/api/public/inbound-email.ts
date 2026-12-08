import { createFileRoute } from "@tanstack/react-router";
import { normalizeInbound } from "@/lib/inbound-email";

// Receives inbound emails (e.g. Postmark inbound webhook) sent with the CRM address in Cc/Bcc.
// Auth: ?token=<INBOUND_EMAIL_SECRET> in the webhook URL.
export const Route = createFileRoute("/api/public/inbound-email")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env.INBOUND_EMAIL_SECRET;
        const token = new URL(request.url).searchParams.get("token");
        if (!secret || token !== secret) return new Response("Neautorizováno", { status: 401 });

        let payload: unknown;
        try {
          payload = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Neplatný JSON" }, { status: 400 });
        }
        const mail = normalizeInbound(payload);
        if (!mail) return Response.json({ ok: false, error: "Chybí odesílatel" }, { status: 400 });

        const { processInboundMail } = await import("@/lib/inbound-email.server");
        const r = await processInboundMail(mail);
        if (r.status === "error") return Response.json({ ok: false, error: r.reason }, { status: 500 });
        return Response.json({ ok: true, ...r });
      },
    },
  },
});
