import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/cron/deal-leadership-reports")({
  server:{handlers:{POST:handle}},
});

async function handle({request}:{request:Request}) {
  const unauthorized=await authenticateCronRequest(request);
  if(unauthorized) return Response.json({ok:false,error:unauthorized.status===401 ? "Neautorizováno." : "Server není správně nakonfigurován."},{status:unauthorized.status});
  try {
    const {runManagerSchedule}=await import("@/lib/deal-manager-email.server");
    return Response.json(await runManagerSchedule("leadership"));
  } catch(error) {
    console.error("[deal-leadership-reports]",error instanceof Error ? error.message : "Odeslání selhalo");
    return Response.json({ok:false,error:"Nepodařilo se odeslat e-mailový přehled pro vedení."},{status:500});
  }
}