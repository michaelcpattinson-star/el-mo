import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { company } from "@/lib/company";
import type { AuditResult } from "@/lib/audit/types";
import { ENGINE_LABELS, type CheckResult } from "@/lib/checks/result";
import { ENGINE_IDS, type EngineId } from "@/lib/engines/types";
import { naturalList } from "@/lib/text";

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: "#14161a" },
  h1: { fontSize: 20, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  h2: { fontSize: 13, fontFamily: "Helvetica-Bold", marginTop: 18, marginBottom: 6 },
  muted: { color: "#5b6270" },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3, borderBottom: "0.5pt solid #e3e6eb" },
  score: { fontSize: 36, fontFamily: "Helvetica-Bold", color: "#0f6e6e" },
  fix: { marginBottom: 8 },
  bold: { fontFamily: "Helvetica-Bold" },
  answer: { marginTop: 6, padding: 6, backgroundColor: "#f4f5f7" },
});

const STATUS_LABEL = { pass: "OK", warn: "Improve", fail: "Missing", skipped: "Not checked" } as const;

export function ReportDocument({ result, audit, date }: { result: CheckResult; audit: AuditResult | null; date: string }) {
  const sum = result.summary;
  const engines = ENGINE_IDS.filter((e): e is EngineId => e in result.progress);
  return (
    <Document title={`AI visibility report: ${result.business.name}`}>
      <Page size="A4" style={s.page}>
        <Text style={s.muted}>{company().BRAND_NAME} · AI visibility report · {date}</Text>
        <Text style={s.h1}>
          {result.business.name}, {result.business.town}
        </Text>

        {sum ? (
          <View>
            <Text style={s.score}>{Math.round(sum.score)}/100</Text>
            <Text>
              Named in {sum.mentionedIn} of {sum.answersOk} answers from {naturalList(engines.map((e) => ENGINE_LABELS[e]))}.
            </Text>
            {engines.map((e) => {
              const es = result.byEngine[e];
              return (
                <View key={e} style={s.row}>
                  <Text>{ENGINE_LABELS[e]}</Text>
                  <Text>{es ? `${es.mentionedIn} of ${es.answersOk}` : "no answer"}</Text>
                </View>
              );
            })}
          </View>
        ) : (
          <Text>We could not get answers from the AI tools for this check.</Text>
        )}

        {result.competitors.length > 0 && (
          <View>
            <Text style={s.h2}>Recommended instead of you</Text>
            {result.competitors.map((c, i) => (
              <View key={c.name} style={s.row}>
                <Text>
                  {i + 1}. {c.name}
                </Text>
                <Text>named in {c.mentions} answers</Text>
              </View>
            ))}
          </View>
        )}

        {audit && audit.fixes.length > 0 && (
          <View>
            <Text style={s.h2}>Your top fixes</Text>
            {audit.fixes.map((f, i) => (
              <View key={f.key} style={s.fix} wrap={false}>
                <Text style={s.bold}>
                  {i + 1}. {f.title}
                </Text>
                <Text>Why: {f.why}</Text>
                <Text>How: {f.how}</Text>
              </View>
            ))}
          </View>
        )}

        {audit && (
          <View>
            <Text style={s.h2}>What we checked</Text>
            {audit.checks.map((c) => (
              <View key={c.key} style={s.row} wrap={false}>
                <Text style={{ width: "35%" }}>{c.label}</Text>
                <Text style={{ width: "15%" }}>{STATUS_LABEL[c.status]}</Text>
                <Text style={{ width: "50%" }}>{c.detail}</Text>
              </View>
            ))}
          </View>
        )}

        {result.example && (
          <View wrap={false}>
            <Text style={s.h2}>What {ENGINE_LABELS[result.example.engine]} said</Text>
            <Text style={s.muted}>Asked: &ldquo;{result.example.prompt}&rdquo;</Text>
            <Text style={s.answer}>{result.example.text.replace(/\*\*/g, "")}</Text>
          </View>
        )}

        <Text style={[s.muted, { marginTop: 18 }]}>
          AI answers vary by person, wording and day. This report is based on a sample of answers and is not a guarantee
          of what every patient sees.
        </Text>
      </Page>
    </Document>
  );
}

export function renderReportPdf(result: CheckResult, audit: AuditResult | null, date: Date): Promise<Buffer> {
  const label = date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });
  return renderToBuffer(<ReportDocument result={result} audit={audit} date={label} />);
}
