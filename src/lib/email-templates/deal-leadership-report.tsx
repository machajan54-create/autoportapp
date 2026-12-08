import React from "react";
import type { TemplateEntry } from "./registry";
import { ManagerReportEmail, reportPreview } from "./_deal-manager";
import type { ManagerReportData } from "@/lib/deal-manager-reports";

const Email = (props: { recipientName?: string; report?: ManagerReportData }) => <ManagerReportEmail {...props} scopeLabel="Celá firma" />;
export const template = { component:Email, subject:(data:Record<string,unknown>) => `AUTOPORT — ${data["mode"] === "weekly" ? "týdenní" : "denní"} report pro vedení`, displayName:"Vedení — report obchodních případů", previewData:reportPreview } satisfies TemplateEntry;