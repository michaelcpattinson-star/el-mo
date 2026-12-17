import { describe, expect, it, vi } from "vitest";
import type { CheckResult } from "@/lib/checks/result";
import type { AuditResult } from "@/lib/audit/types";

vi.mock("server-only", () => ({}));

const result: CheckResult = {
  runId: "r", paid: false, kind: null, questions: [], status: "completed", done: true, business: { name: "Smile <Dental>", town: "Harrogate" },
  progress: { openai: { answered: 10, failed: 0, total: 10 }, gemini: { answered: 10, failed: 0, total: 10 }, perplexity: { answered: 10, failed: 0, total: 10 } },
  summary: { score: 23.3, mentionRate: 0.2, answersOk: 30, answersTotal: 30, mentionedIn: 6 },
  byEngine: { openai: { score: 30, mentionRate: 0.3, answersOk: 10, answersTotal: 10, mentionedIn: 3 } },
  competitors: [{ name: "Harbour Dental", mentions: 21 }],
  example: { engine: "gemini", prompt: "Best dentist?", text: "Try **Harbour Dental**.", mentionsYou: false },
  failedEngines: [],
};
const audit: AuditResult = {
  checks: [{ key: "schema", label: "Business schema markup", status: "fail", detail: "None found." }],
  fixes: [
    { key: "few_reviews", title: "Get more Google reviews", why: "w", how: "h", impact: 85 },
    { key: "no_faq", title: "Answer patients' questions", why: "w", how: "h", impact: 65 },
  ],
};

describe("report email", async () => {
  const { reportEmail } = await import("@/lib/report/email");
  it("leads with the result, lists fixes and escapes HTML", () => {
    const m = reportEmail({ result, fixes: audit.fixes, reportUrl: "https://app/report/r", bookingUrl: "https://cal/x" });
    expect(m.subject).toBe("Your AI visibility report: Smile <Dental>");
    expect(m.text).toContain("Smile <Dental> was named in 6 of 30 AI answers (score 23/100).");
    expect(m.text).toContain("1. Get more Google reviews");
    expect(m.html).toContain("Smile &lt;Dental&gt;");
    expect(m.html).not.toContain("<Dental>");
    expect(m.html).toContain("https://app/report/r");
  });
});

describe("PDF report", async () => {
  const { renderReportPdf } = await import("@/lib/report/pdf");
  it("renders a PDF with and without an audit", async () => {
    const pdf = await renderReportPdf(result, audit, new Date("2026-12-06T12:00:00Z"));
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(2000);
    const bare = await renderReportPdf({ ...result, summary: null, competitors: [], example: null }, null, new Date());
    expect(bare.subarray(0, 4).toString()).toBe("%PDF");
  }, 30_000);
});

describe("sendEmail", async () => {
  const { sendEmail } = await import("@/lib/email/resend");
  it("logs instead of sending without an API key", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    expect(await sendEmail({ from: "a@b" }, { to: "x@y", subject: "s", html: "h", text: "t" })).toEqual({ id: null });
    expect(log).toHaveBeenCalled();
  });
  it("posts attachments as base64", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ id: "em_1" }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await sendEmail({ apiKey: "k", from: "a@b" }, { to: "x@y", subject: "s", html: "h", text: "t", attachments: [{ filename: "r.pdf", content: Buffer.from("hi") }] });
    expect(r.id).toBe("em_1");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).attachments[0]).toEqual({ filename: "r.pdf", content: "aGk=" });
    vi.unstubAllGlobals();
  });
});
