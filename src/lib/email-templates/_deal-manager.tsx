import React from "react";
import { Head, Heading, Html, Preview, Section, Text } from "@react-email/components";
import { Body, Container, Footer, Header, PrimaryButton, styles } from "./_layout";
import type { ManagerReportCase, ManagerReportData } from "@/lib/deal-manager-reports";
import { DEAL_STAGE_LABEL } from "@/lib/deals.functions";

const body = { ...styles.body, backgroundColor: "#ffffff" };
const actionUrl = "https://www.autoport-app.cz/deals/dashboard";

export function DealCaseDetails({ item }: { item: ManagerReportCase }) {
  return (
    <Section style={styles.metaBox}>
      <Text style={styles.title}>{item.label}</Text>
      <Text style={styles.metaRow}><strong>Prodejce:</strong> {item.ownerName}</Text>
      <Text style={styles.metaRow}><strong>Follow-up:</strong> {item.followUp}</Text>
      {item.reasons.length > 0 && <Text style={styles.metaRow}><strong>K řešení:</strong> {item.reasons.join(" · ")}</Text>}
      {item.summary && <Text style={styles.details}>{item.summary}</Text>}
    </Section>
  );
}

export function ManagerAttentionEmail({ recipientName = "", scopeLabel, cases = [], total = 0 }: { recipientName?: string; scopeLabel: string; cases?: ManagerReportCase[]; total?: number }) {
  return (
    <Html lang="cs"><Head /><Preview>{`${scopeLabel}: ${total} případů vyžaduje pozornost`}</Preview>
      <Body style={body}><Container style={styles.container}><Header /><Section style={styles.content}>
        <Heading style={styles.h1}>Obchodní případy k řešení</Heading>
        <Text style={styles.lead}>{recipientName ? `${recipientName}, ` : ""}{scopeLabel}: {total} otevřených případů vyžaduje pozornost.</Text>
        {cases.map((item) => <DealCaseDetails key={item.id} item={item} />)}
        {total > cases.length && <Text style={styles.lead}>Zobrazeno {cases.length} z {total} případů; ostatní jsou v přehledu.</Text>}
        <PrimaryButton href={actionUrl}>Otevřít přehled případů</PrimaryButton>
      </Section><Footer /></Container></Body>
    </Html>
  );
}

export function ManagerReportEmail({ recipientName = "", scopeLabel, report }: { recipientName?: string; scopeLabel: string; report?: ManagerReportData }) {
  if (!report) return <Html lang="cs"><Head /><Body style={body}><Text>Report obchodních případů</Text></Body></Html>;
  return (
    <Html lang="cs"><Head /><Preview>{`${scopeLabel}: ${report.mode === "weekly" ? "týdenní" : "denní"} report za ${report.periodLabel}`}</Preview>
      <Body style={body}><Container style={styles.container}><Header /><Section style={styles.content}>
        <Heading style={styles.h1}>{report.mode === "weekly" ? "Týdenní report" : "Shrnutí za minulý den"} — {scopeLabel}</Heading>
        <Text style={styles.lead}>{recipientName ? `${recipientName}, ` : ""}přehled za {report.periodLabel}.</Text>
        <Section style={styles.metaBox}>
          <Text style={styles.metaRow}><strong>Nové případy:</strong> {report.newCases}</Text>
          <Text style={styles.metaRow}><strong>Změny fáze:</strong> {report.stageChanges}</Text>
          <Text style={styles.metaRow}><strong>Vyhráno / ztraceno:</strong> {report.won} / {report.lost}</Text>
          <Text style={styles.metaRow}><strong>Aktuálně otevřené / k řešení:</strong> {report.openCases} / {report.attentionCount}</Text>
        </Section>
        <Heading as="h2" style={styles.title}>Případy prodejců</Heading>
        {report.sellers.length === 0 && <Text style={styles.lead}>Za období není zaznamenaná nová aktivita ani otevřený problém.</Text>}
        {report.sellers.map((seller) => <Section key={seller.name} style={styles.metaBox}>
          <Text style={styles.title}>{seller.name}</Text>
          <Text style={styles.metaRow}>Nové: {seller.newCases} · Změny fáze: {seller.stageChanges}</Text>
          <Text style={styles.metaRow}>Vyhráno: {seller.won} · Ztraceno: {seller.lost} · K řešení: {seller.attention}</Text>
        </Section>)}
        {report.changes.length > 0 && <><Heading as="h2" style={styles.title}>Zaznamenané změny</Heading>
          {report.changes.map((change, index) => <Text key={`${change.deal_id}-${index}`} style={styles.metaRow}>
            {change.label}: {DEAL_STAGE_LABEL[change.from_stage || ""] || "—"} → {DEAL_STAGE_LABEL[change.to_stage] || change.to_stage}{change.changed_by_name ? ` (${change.changed_by_name})` : ""}
          </Text>)}
        </>}
        {report.newDeals.length > 0 && <><Heading as="h2" style={styles.title}>Nové případy</Heading>{report.newDeals.map((item) => <DealCaseDetails key={item.id} item={item} />)}</>}
        {report.attention.length > 0 && <><Heading as="h2" style={styles.title}>Aktuálně vyžadují pozornost</Heading>{report.attention.map((item) => <DealCaseDetails key={item.id} item={item} />)}</>}
        {(report.newCases > report.newDeals.length || report.attentionCount > report.attention.length || report.stageChanges > report.changes.length) && <Text style={styles.lead}>Detailní seznamy obsahují nejvýše 20 položek; úplný přehled je v aplikaci.</Text>}
        <PrimaryButton href={actionUrl}>Otevřít přehled případů</PrimaryButton>
      </Section><Footer /></Container></Body>
    </Html>
  );
}

export const attentionPreview = { recipientName:"Patrik", total:1, cases:[{id:"preview",label:"Nová s.r.o. · Citroën C3",ownerName:"Lukáš Hykš",followUp:"7. 12. 2026 9:00",summary:"Zákazník: Nová s.r.o.\nVůz: Citroën C3\nDalší krok: Připravit nabídku.",reasons:["Follow-up po termínu"]}] };
export const reportPreview = { recipientName:"Patrik", mode:"daily", report:{ mode:"daily",periodLabel:"7. 12. 2026",newCases:1,stageChanges:1,won:0,lost:0,openCases:5,attentionCount:1,sellers:[{name:"Lukáš Hykš",newCases:1,stageChanges:1,won:0,lost:0,attention:1}],newDeals:attentionPreview.cases,attention:attentionPreview.cases,changes:[] } };