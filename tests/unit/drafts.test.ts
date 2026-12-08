import { describe, expect, it, vi } from "vitest";
import { buildDraftContext, type DraftAnswer } from "@/lib/drafts/context";
import { approvedDraftEmail } from "@/lib/drafts/email";
import { createClaudeDrafter, createTemplateDrafter, toDrafts } from "@/lib/drafts/generate";
import { reportsToAutoSend } from "@/lib/monthly/auto-send";

const clinic = { name: "Smile Dental", town: "Harrogate", type: "dental" as const, website: "smiledental.co.uk" };
const a = (over: Partial<DraftAnswer>): DraftAnswer => ({
  engine: "openai",
  promptText: "Best dentist in Harrogate?",
  status: "ok",
  searchQueries: [],
  citations: [],
  mentions: [],
  ...over,
});

describe("buildDraftContext", () => {
  const ctx = buildDraftContext(clinic, [
    a({
      searchQueries: ["dentist Harrogate", "Dentist Harrogate reviews"],
      mentions: [{ entityName: "Harbour Dental", isTarget: false }],
      citations: [{ url: "https://www.doctify.com/x" }, { url: "https://smiledental.co.uk/" }],
    }),
    a({
      engine: "gemini",
      searchQueries: ["dentist harrogate"],
      mentions: [
        { entityName: "Harbour Dental", isTarget: false },
        { entityName: "Oakwood", isTarget: false },
      ],
      citations: [{ url: "https://doctify.com/y" }],
    }),
    a({ promptText: "Emergency dentist in Harrogate?", mentions: [{ entityName: "Smile Dental", isTarget: true }] }),
    a({ engine: "claude", promptText: "Invisalign Harrogate?", status: "error", searchQueries: ["ignored"] }),
  ]);

  it("counts searches case-insensitively, most frequent first, ignoring failed answers", () => {
    expect(ctx.topSearches[0]).toEqual({ query: "dentist Harrogate", count: 2 });
    expect(ctx.topSearches.map((s) => s.query)).not.toContain("ignored");
  });
  it("lists questions where the clinic was never named", () => {
    expect(ctx.missedQuestions).toEqual(["Best dentist in Harrogate?"]);
  });
  it("ranks competitors and the sites quoted without the clinic, skipping its own site", () => {
    expect(ctx.competitors[0]).toEqual({ name: "Harbour Dental", count: 2 });
    expect(ctx.quotedSites).toEqual([{ domain: "doctify.com", count: 2 }]);
  });
});

describe("drafters", () => {
  const ctx = buildDraftContext(clinic, [
    a({
      searchQueries: ["dentist Harrogate"],
      mentions: [{ entityName: "Harbour", isTarget: false }],
      citations: [{ url: "https://doctify.com/x" }],
    }),
  ]);

  it("the template drafter returns one of each kind plus outreach", async () => {
    const drafts = await createTemplateDrafter().draft(ctx);
    expect(drafts.map((d) => d.kind)).toEqual([
      "faq_page",
      "gbp_description",
      "gbp_post",
      "review_request",
      "outreach",
    ]);
    expect(drafts[0].content).toContain("<h2>Best dentist in Harrogate?</h2>");
  });

  it("escapes FAQ HTML and caps outreach at 3", () => {
    const drafts = toDrafts(ctx, {
      faq: { reason: "r", items: [{ question: "<script>", answer: "a & b" }] },
      gbpDescription: { reason: "r", text: "x".repeat(900) },
      gbpPost: { reason: "r", text: "post" },
      reviewRequest: { reason: "r", subject: "S", body: "B" },
      outreach: [1, 2, 3, 4].map((i) => ({ site: `s${i}.com`, reason: "r", email: "e" })),
    });
    expect(drafts[0].content).toContain("&lt;script&gt;");
    expect(drafts[0].content).toContain("a &amp; b");
    expect(drafts[1].content).toHaveLength(750);
    expect(drafts.filter((d) => d.kind === "outreach")).toHaveLength(3);
  });

  it("the Claude drafter sends the tracking data and parses structured output", async () => {
    const parse = vi.fn().mockResolvedValue({
      stop_reason: "end_turn",
      parsed_output: {
        faq: { reason: "r", items: [{ question: "Q", answer: "A" }] },
        gbpDescription: { reason: "r", text: "D" },
        gbpPost: { reason: "r", text: "P" },
        reviewRequest: { reason: "r", subject: "S", body: "B" },
        outreach: [],
      },
    });
    const drafts = await createClaudeDrafter({ model: "m", client: { messages: { parse } } as never }).draft(ctx);
    expect(drafts).toHaveLength(4);
    const sent = parse.mock.calls[0][0];
    expect(sent.messages[0].content).toContain("dentist Harrogate (1)");
    expect(sent.system).toMatch(/EVERY patient/);
  });
});

describe("approvedDraftEmail", () => {
  it("escapes content and says what to do", () => {
    const m = approvedDraftEmail({
      title: "FAQ",
      kind: "faq_page",
      content: "<h1>x</h1>",
      reason: "why",
      businessName: "Smile",
      dashboardUrl: "https://a.b/app/fixes",
    });
    expect(m.subject).toBe("Ready to use: FAQ");
    expect(m.html).toContain("&lt;h1&gt;x&lt;/h1&gt;");
    expect(m.text).toContain("What to do: Add this as a page");
  });
});

describe("reportsToAutoSend", () => {
  it("sends drafts that nobody held", () => {
    expect(
      reportsToAutoSend([
        { id: "a", status: "draft", hold: false },
        { id: "b", status: "draft", hold: true },
        { id: "c", status: "sent", hold: false },
      ]),
    ).toEqual(["a"]);
  });
});
