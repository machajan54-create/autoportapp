import React from "react";
import { Head, Heading, Html, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";
import { Body, Container, Footer, Header, PrimaryButton, styles } from "./_layout";
import { DealCaseDetails, attentionPreview } from "./_deal-manager";
import type { ManagerReportCase } from "@/lib/deal-manager-reports";

const Email = ({ recipientName="", cases=[], total=0 }: {recipientName?:string;cases?:ManagerReportCase[];total?:number}) => (
  <Html lang="cs"><Head /><Preview>{`Nové obchodní případy: ${total}`}</Preview><Body style={{...styles.body,backgroundColor:"#ffffff"}}><Container style={styles.container}><Header /><Section style={styles.content}>
    <Heading style={styles.h1}>{total === 1 ? "Nový obchodní případ" : "Nové obchodní případy"}</Heading>
    <Text style={styles.lead}>{recipientName ? `${recipientName}, ` : ""}v aplikaci {total === 1 ? "přibyl nový případ" : `přibylo ${total} případů`}.</Text>
    {cases.map((item) => <DealCaseDetails key={item.id} item={item} />)}
    {total > cases.length && <Text style={styles.lead}>Zobrazeno {cases.length} z {total} případů; ostatní jsou v přehledu.</Text>}
    <PrimaryButton href="https://www.autoport-app.cz/deals/dashboard">Otevřít přehled případů</PrimaryButton>
  </Section><Footer /></Container></Body></Html>
);
export const template = {component:Email,subject:"AUTOPORT — nové obchodní případy",displayName:"Nový obchodní případ — vedoucí",previewData:attentionPreview} satisfies TemplateEntry;