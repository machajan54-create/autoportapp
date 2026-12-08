import { Sparkles } from "lucide-react";

type SummaryDeal = {
  ai_summary: string | null;
  client_name?: string | null;
  vehicle: string | null;
  follow_up_at?: string | null;
};

export function DealSummary({ deal }: { deal: SummaryDeal }) {
  const followUp = deal.follow_up_at ? new Date(deal.follow_up_at) : null;
  const fallback = [
    `Zákazník: ${deal.client_name || "Neuveden"}`,
    `Vůz: ${deal.vehicle || "Neuveden"}`,
    `Další krok: ${followUp && Number.isFinite(followUp.getTime()) ? `Follow-up ${followUp.toLocaleString("cs-CZ", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Prague" })}` : "Zatím není uveden"}`,
  ].join("\n");
  return (
    <div className="mt-2 flex min-w-0 items-start gap-2 text-sm">
      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <p className="min-w-0 whitespace-pre-line break-words text-foreground">{deal.ai_summary?.trim() || fallback}</p>
    </div>
  );
}