import { beforeEach, describe, expect, it, vi } from "vitest";

const fixtures=vi.hoisted(()=>({
  send:vi.fn(async()=>({sent:true})),
  revoked:false,
  deals:[
    {id:"sales-case",owner_id:"seller",owner_name:"Lukáš",client_name:"Obchod",vehicle:"Citroën C3",stage:"lead",created_at:"2026-12-07T12:00:00Z",follow_up_at:null,stage_changed_at:"2026-12-07T12:00:00Z",ai_summary:null},
    {id:"service-case",owner_id:"service",owner_name:"Servis",client_name:"Servis",vehicle:"Citroën C4",stage:"lead",created_at:"2026-12-07T12:00:00Z",follow_up_at:null,stage_changed_at:"2026-12-07T12:00:00Z",ai_summary:null},
  ],
}));

vi.mock("@/lib/email-templates/send-email",()=>({sendTemplateEmail:fixtures.send}));
vi.mock("@/integrations/supabase/client.server",()=>({supabaseAdmin:{from:(table:string)=>{
  const filters=new Map<string,unknown>();
  const salesId="8a2394bc-8071-4121-bfca-9c2637dcf7bc";
  const chain={
    select:()=>chain,
    eq:(key:string,value:unknown)=>{filters.set(key,value);return chain;},
    order:()=>chain,
    gte:()=>chain,
    lt:()=>chain,
    range:()=>chain,
    maybeSingle:async()=>({data:{id:filters.get("id"),email:filters.get("id")===salesId ? "sales@example.test" : "leadership@example.test",full_name:filters.get("id")===salesId ? "Klára" : "Patrik",approved:true,is_department_head:!fixtures.revoked,department:filters.get("id")===salesId ? "obchod" : "vedeni"},error:null}),
    then:(resolve:(result:{data:unknown[];error:null})=>unknown)=>{
      let data:unknown[]=[];
      if(table==="user_roles") data=filters.get("user_id")===salesId || fixtures.revoked ? [] : [{role:"admin"}];
      if(table==="user_modules") data=[{module:"deals"}];
      if(table==="profiles") data=[{id:"seller"}];
      if(table==="deals") data=fixtures.deals;
      return Promise.resolve(resolve({data,error:null}));
    },
  };
  return chain;
}}}));

import { notifyManagersOfNewDeals, runManagerSchedule, sendManagerPeriodReport } from "../deal-manager-email.server";

beforeEach(()=>{fixtures.send.mockClear();fixtures.revoked=false;});

describe("e-maily vedoucím",()=>{
  it("nový případ odešle Kláře jen za obchod a Patrikovi za celou firmu",async()=>{
    await notifyManagersOfNewDeals(["sales-case","service-case"]);
    expect(fixtures.send).toHaveBeenCalledTimes(2);
    expect(fixtures.send).toHaveBeenCalledWith("deal-new-case","sales@example.test",expect.objectContaining({templateData:expect.objectContaining({total:1})}));
    expect(fixtures.send).toHaveBeenCalledWith("deal-new-case","leadership@example.test",expect.objectContaining({templateData:expect.objectContaining({total:2})}));
  });
  it("denní report má jednoho příjemce a odpovídající rozsah",async()=>{
    await sendManagerPeriodReport("sales","daily",new Date("2026-12-08T06:17:00Z"));
    expect(fixtures.send).toHaveBeenCalledTimes(1);
    expect(fixtures.send).toHaveBeenCalledWith("deal-sales-report","sales@example.test",expect.objectContaining({idempotencyKey:"deal-sales-report-daily-8a2394bc-8071-4121-bfca-9c2637dcf7bc-2026-12-07",templateData:expect.objectContaining({report:expect.objectContaining({newCases:1,attentionCount:1})})}));
  });
  it("týdenní report vedení zahrnuje i jiné oddělení",async()=>{
    await sendManagerPeriodReport("leadership","weekly",new Date("2026-12-08T06:17:00Z"));
    expect(fixtures.send).toHaveBeenCalledWith("deal-leadership-report","leadership@example.test",expect.objectContaining({templateData:expect.objectContaining({mode:"weekly",report:expect.objectContaining({attentionCount:2})})}));
  });
  it("odebrání role vedoucího zastaví další reporty",async()=>{
    fixtures.revoked=true;
    expect(await sendManagerPeriodReport("sales","daily")).toEqual({sent:false,reason:"recipient_not_authorized"});
    expect(fixtures.send).not.toHaveBeenCalled();
  });
  it("opakovaná hodinová kontrola používá stejný deduplikační klíč",async()=>{
    await runManagerSchedule("sales",new Date("2026-12-08T10:17:00Z"));
    await runManagerSchedule("sales",new Date("2026-12-08T11:17:00Z"));
    const first=fixtures.send.mock.calls[0];
    const second=fixtures.send.mock.calls[1];
    expect(first).toBeDefined();
    expect(second).toEqual(first);
  });
});