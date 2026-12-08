import { createHash } from "node:crypto";
import { formatInTimeZone } from "date-fns-tz";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";
import { canReceiveDealNotifications } from "./deal-notifications";
import { attentionReasons } from "./deals-stats";
import { buildManagerReport, isDealInManagerScope, reportCase, reportWindow, scheduledReportModes, REPORT_TIME_ZONE, type ReportDeal, type ReportMode, type ReportStageChange } from "./deal-manager-reports";

export type ManagerScope = "sales" | "leadership";
// Each periodic report has one designated, server-authorized recipient.
const MANAGERS = {
  sales: { userId:"8a2394bc-8071-4121-bfca-9c2637dcf7bc", reportTemplate:"deal-sales-report", attentionTemplate:"deal-sales-attention" },
  leadership: { userId:"d8b621fa-6c58-4c31-b987-df2a476a2595", reportTemplate:"deal-leadership-report", attentionTemplate:"deal-leadership-attention" },
} as const;

const digest = (value:string) => createHash("sha256").update(value).digest("hex");

async function managerContext(scope: ManagerScope) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const config = MANAGERS[scope];
  const [profile, roles, modules] = await Promise.all([
    supabaseAdmin.from("profiles").select("id,email,full_name,approved,department,is_department_head").eq("id",config.userId).maybeSingle(),
    supabaseAdmin.from("user_roles").select("role").eq("user_id",config.userId),
    supabaseAdmin.from("user_modules").select("module").eq("user_id",config.userId).eq("module","deals"),
  ]);
  if (profile.error || roles.error || modules.error) throw new Error("Nepodařilo se ověřit příjemce reportu.");
  const manager = profile.data;
  const isAdmin = roles.data?.some((role) => role.role === "admin") ?? false;
  if (!manager?.email || !canReceiveDealNotifications({isAdmin, approved:manager.approved, isDepartmentHead:manager.is_department_head, department:manager.department, hasDealsModule:(modules.data?.length ?? 0)>0})) return null;
  if (scope === "sales" && manager.department !== "obchod") return null;
  if (scope === "leadership" && !isAdmin && manager.department !== "vedeni") return null;
  const {data:team,error} = await supabaseAdmin.from("profiles").select("id").eq("department","obchod");
  if (error) throw new Error("Nepodařilo se načíst obchodní oddělení.");
  return {supabaseAdmin,config,manager,recipientEmail:manager.email,teamIds:new Set((team ?? []).map((person) => person.id))};
}

type ManagerContext = NonNullable<Awaited<ReturnType<typeof managerContext>>>;

async function scopeDeals(context: ManagerContext, scope: ManagerScope): Promise<ReportDeal[]> {
  const rows:ReportDeal[] = [];
  for (let offset=0;;offset+=1000) {
    const {data,error} = await context.supabaseAdmin.from("deals")
      .select("id,title,client_name,vehicle,stage,owner_id,owner_name,created_at,stage_changed_at,follow_up_at,ai_summary")
      .order("id").range(offset,offset+999);
    if (error) throw new Error("Nepodařilo se načíst případy pro report.");
    rows.push(...(data ?? []).filter((deal) => isDealInManagerScope(deal,scope,context.teamIds)));
    if ((data?.length ?? 0)<1000) return rows;
  }
}

async function periodHistory(context:ManagerContext,mode:ReportMode,now:Date):Promise<ReportStageChange[]> {
  const window=reportWindow(mode,now);
  const rows:ReportStageChange[]=[];
  for(let offset=0;;offset+=1000) {
    const {data,error}=await context.supabaseAdmin.from("deal_stage_history")
      .select("deal_id,from_stage,to_stage,changed_at,changed_by_name")
      .gte("changed_at",window.start).lt("changed_at",window.end).order("changed_at",{ascending:false}).range(offset,offset+999);
    if(error) throw new Error("Nepodařilo se načíst práci na obchodních případech.");
    rows.push(...(data ?? []));
    if((data?.length ?? 0)<1000) return rows;
  }
}

export async function notifyManagersOfNewDeals(ids: string[]) {
  if(ids.length===0) return;
  // New-case sends are event-driven, not a recurring list send.
  for(const scope of ["sales","leadership"] as const) {
    try {
      const context=await managerContext(scope);
      if(!context) continue;
      const deals=(await scopeDeals(context,scope)).filter((deal) => ids.includes(deal.id));
      if(deals.length===0) continue;
      await sendTemplateEmail("deal-new-case",context.recipientEmail,{idempotencyKey:`deal-new-${context.manager.id}-${digest(deals.map((deal)=>deal.id).sort().join(","))}`,templateData:{recipientName:context.manager.full_name || "",total:deals.length,cases:deals.slice(0,20).map((deal)=>reportCase(deal))}});
    } catch(error) {
      // A failed email must not undo a successfully created deal.
      console.error("[deal-manager-new]",scope,error instanceof Error ? error.message : "Odeslání selhalo");
    }
  }
}

export async function sendManagerPeriodReport(scope:ManagerScope,mode:ReportMode,now=new Date()) {
  const context=await managerContext(scope);
  if(!context) return {sent:false,reason:"recipient_not_authorized"};
  const deals=await scopeDeals(context,scope);
  const history=await periodHistory(context,mode,now);
  const report=buildManagerReport(deals,history,mode,now);
  const window=reportWindow(mode,now);
  return sendTemplateEmail(context.config.reportTemplate,context.recipientEmail,{idempotencyKey:`${context.config.reportTemplate}-${mode}-${context.manager.id}-${window.startDay}`,templateData:{recipientName:context.manager.full_name || "",mode,report}});
}

export async function runManagerSchedule(scope:ManagerScope,now=new Date()) {
  const context=await managerContext(scope);
  if(!context) return {ok:true,skipped:"recipient_not_authorized"};
  const deals=await scopeDeals(context,scope);
  const attention=deals.filter((deal)=>attentionReasons(deal,now).length>0);
  const results:Array<{kind:string;sent:boolean}>=[];
  // Single recipient and distinct scope-specific template per schedule.
  if(attention.length>0) {
    const signature=attention.map((deal)=>`${deal.id}:${attentionReasons(deal,now).join(",")}:${deal.follow_up_at || ""}:${deal.stage_changed_at || deal.created_at}`).sort().join("|");
    const day=formatInTimeZone(now,REPORT_TIME_ZONE,"yyyy-MM-dd");
    const result=await sendTemplateEmail(context.config.attentionTemplate,context.recipientEmail,{idempotencyKey:`${context.config.attentionTemplate}-${day}-${digest(signature)}`,templateData:{recipientName:context.manager.full_name || "",total:attention.length,cases:attention.slice(0,20).map((deal)=>reportCase(deal,now))}});
    results.push({kind:"attention",sent:result.sent});
  }
  for(const mode of scheduledReportModes(now)) {
    const result=await sendManagerPeriodReport(scope,mode,now);
    results.push({kind:mode,sent:result.sent});
  }
  return {ok:true,results};
}