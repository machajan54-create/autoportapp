import React from "react";
import type { TemplateEntry } from "./registry";
import { ManagerReportEmail, reportPreview } from "./_deal-manager";
import type { ManagerReportData } from "@/lib/deal-manager-reports";

const Email = (props: { recipientName?: string; report?: ManagerReportData }) => <ManagerReportEmail {...props} scopeLabel="Obchodní oddělení" />;
export const template = { component:Email, subject:(data:Record<string,unknown>) => `AUTOPORT — ${data["mode"] === "weekly" ? "týdenní" : "denní"} report obchodu`, displayName:"Obchod — report pro vedoucí", previewData:reportPreview } satisfies TemplateEntry;