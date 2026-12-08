import React from "react";
import type { TemplateEntry } from "./registry";
import { ManagerAttentionEmail, attentionPreview } from "./_deal-manager";
import type { ManagerReportCase } from "@/lib/deal-manager-reports";

const Email = (props: { recipientName?: string; cases?: ManagerReportCase[]; total?:number }) => <ManagerAttentionEmail {...props} scopeLabel="Obchodní oddělení" />;
export const template = { component:Email, subject:"AUTOPORT — obchodní případy k řešení v obchodu", displayName:"Obchod — případy k řešení", previewData:attentionPreview } satisfies TemplateEntry;