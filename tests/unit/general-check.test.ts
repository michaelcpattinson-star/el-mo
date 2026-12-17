import { describe, expect, it, vi } from "vitest";
import { draftQuestions, htmlToText, isPrivateAddress, mockDraftAsk } from "@/lib/checks/draft";
import {
  DraftInput,
  GeneralCheckInput,
  checkKey,
  domainOf,
  generalBusinessId,
  marketCountry,
  placeLabel,
  splitUnique,
  templateQuestions,
  withoutBusinessName,
} from "@/lib/checks/general";
import { searchLocation } from "@/lib/engines/types";
import { buildCheckResult, type ResultAnswerRow } from "@/lib/checks/result";
import { type CheckStore, startFreeCheck } from "@/lib/checks/start";

vi.mock("server-only", () => ({}));

const ten = Array.from({ length: 10 }, (_, i) => ({ text: `Which coffee shop in Olney is best, option ${i}?`, own: false }));
const baseCheck = {
  kind: "local",
  name: "Copper Pot",
  website: "https://www.copperpot.co.uk/menu",
  town: "Olney",
  category: "coffee shop",
  questions: ten,
};

describe("general check input", () => {
  it("needs a town for local businesses but not for brands", () => {
    expect(GeneralCheckInput.safeParse(baseCheck).success).toBe(true);
    expect(GeneralCheckInput.safeParse({ ...baseCheck, town: null }).success).toBe(false);
    expect(GeneralCheckInput.safeParse({ ...baseCheck, kind: "brands", town: null }).success).toBe(true);
    expect(DraftInput.safeParse({ kind: "local", name: "Copper Pot" }).success).toBe(false);
  });

  it("defaults to Gemini in the UK and caps questions", () => {
    const p = GeneralCheckInput.parse(baseCheck);
    expect(p.engine).toBe("gemini");
    expect(p.market).toBe("GB");
    expect(GeneralCheckInput.safeParse({ ...baseCheck, questions: [...ten, ten[0]] }).success).toBe(false);
    expect(GeneralCheckInput.safeParse({ ...baseCheck, engine: "grok" }).success).toBe(false);
  });

  it("allows up to three own questions, and not only own ones", () => {
    const own = (n: number) => Array.from({ length: n }, (_, i) => ({ text: `My own question number ${i}?`, own: true }));
    expect(GeneralCheckInput.safeParse({ ...baseCheck, questions: [...ten.slice(0, 7), ...own(3)] }).success).toBe(true);
    expect(GeneralCheckInput.safeParse({ ...baseCheck, questions: [...ten.slice(0, 6), ...own(4)] }).success).toBe(false);
    expect(GeneralCheckInput.safeParse({ ...baseCheck, questions: own(2) }).success).toBe(false);
  });
});

describe("general check helpers", () => {
  it("reads domains", () => {
    expect(domainOf("https://www.Copperpot.co.uk/menu")).toBe("copperpot.co.uk");
    expect(domainOf("copperpot.co.uk")).toBe("copperpot.co.uk");
    expect(domainOf("not a site")).toBeNull();
    expect(domainOf("javascript:alert(1)")).toBeNull();
    expect(domainOf(null)).toBeNull();
  });

  it("keys businesses by website, and local ones by town too", () => {
    expect(generalBusinessId({ kind: "local", name: "Copper Pot", website: "copperpot.co.uk", town: "Olney" })).toBe("web:copperpot.co.uk:olney");
    expect(generalBusinessId({ kind: "brands", name: "Brightside", website: null, town: null })).toBe("web:brightside");
  });

  it("gives the same key to the same check, whatever the case", () => {
    const a = GeneralCheckInput.parse(baseCheck);
    const b = GeneralCheckInput.parse({ ...baseCheck, town: "OLNEY" });
    expect(checkKey(a)).toBe(checkKey(b));
    expect(checkKey(a)).not.toBe(checkKey({ ...a, engine: "openai" }));
  });

  it("asks worldwide checks with no location, and one country otherwise", () => {
    expect(marketCountry("WW")).toBeUndefined();
    expect(marketCountry("US")).toBe("US");
    expect(searchLocation({})).toBeUndefined();
    expect(searchLocation({ country: "US" })).toMatchObject({ country: "US", timezone: "America/New_York" });
    expect(GeneralCheckInput.safeParse({ ...baseCheck, kind: "brands", town: null, market: "WW" }).success).toBe(true);
    expect(placeLabel("brands", null, "WW")).toBe("the world");
  });

  it("labels where the check is asked from", () => {
    expect(placeLabel("local", "Olney", "GB")).toBe("Olney");
    expect(placeLabel("brands", null, "US")).toBe("the US");
  });

  it("splits strengths on commas but keeps 'and' phrases whole", () => {
    expect(splitUnique("Big upstairs room, fish and chips; dog friendly.")).toEqual(["big upstairs room", "fish and chips", "dog friendly"]);
  });

  it("template questions fit the kind, include strengths, and stay at ten", () => {
    const local = templateQuestions({ kind: "local", category: "Coffee shop", town: "Olney", market: "GB", unique: "big upstairs room" });
    expect(local).toHaveLength(10);
    expect(local.some((q) => q.includes("Olney"))).toBe(true);
    expect(local.at(-1)).toContain("big upstairs room");
    const brand = templateQuestions({ kind: "brands", category: "booking software", town: null, market: "GB" });
    expect(brand[0]).toContain("top 10 booking software");
  });

  it("drops questions that name the business or its website", () => {
    expect(withoutBusinessName(["Is Copper Pot good?", "Best coffee in Olney?", "Is copperpot.co.uk legit?"], "Copper Pot", "copperpot.co.uk")).toEqual([
      "Best coffee in Olney?",
    ]);
  });
});

describe("draftQuestions", () => {
  const input = DraftInput.parse({ kind: "local", name: "Copper Pot", website: "copperpot.co.uk", town: "Olney" });

  it("uses the model's draft, without questions naming the business", async () => {
    const qs = [
      "Is Copper Pot in Olney any good?",
      "Best coffee shop in Olney?",
      "Where can I get brunch in Olney?",
      "Coffee shop near Olney with room for a group?",
      "Dog friendly café in Olney?",
      "Where's open early on Sunday in Olney?",
    ];
    const ask = vi.fn().mockResolvedValue({ category: "coffee shop", summary: "A café.", uniqueSuggestions: ["upstairs room"], questions: qs });
    const readSite = vi.fn().mockResolvedValue("Copper Pot. Coffee and brunch in Olney.");
    const d = await draftQuestions(input, { ask, readSite });
    expect(d.source).toBe("model");
    expect(d.questions).toHaveLength(5);
    expect(d.questions.join(" ")).not.toContain("Copper Pot");
    expect(ask.mock.calls[0][1]).toContain("<website>");
  });

  it("falls back to templates when the model fails or the site can't be read", async () => {
    const d = await draftQuestions(input, { ask: vi.fn().mockRejectedValue(new Error("down")), readSite: vi.fn().mockRejectedValue(new Error("x")) });
    expect(d.source).toBe("template");
    expect(d.questions).toHaveLength(10);
  });

  it("the mock draft never calls out", async () => {
    const d = await draftQuestions(input, { ask: mockDraftAsk(input), readSite: async () => null });
    expect(d.category).toBe("coffee shop");
    expect(d.uniqueSuggestions.length).toBeGreaterThan(0);
  });
});

describe("reading websites safely", () => {
  it("spots private and local addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "::1", "fd00::1", "::ffff:127.0.0.1", "0.0.0.0"]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
    for (const ip of ["8.8.8.8", "172.32.0.1", "2a00:1450::1"]) expect(isPrivateAddress(ip), ip).toBe(false);
  });

  it("turns a page into plain text", () => {
    const t = htmlToText(
      `<html><head><title>Copper Pot</title><meta name="description" content="Coffee in Olney"><script>var x=1</script></head><body><h1>Brunch &amp; more</h1><style>p{}</style><p>Big upstairs room</p></body></html>`,
    );
    expect(t).toBe("Copper Pot\nCoffee in Olney\nCopper Pot Brunch & more Big upstairs room");
  });
});

describe("general check results", () => {
  const row = (promptText: string, names: [string, boolean][]): ResultAnswerRow => ({
    engine: "gemini",
    promptText,
    status: "ok",
    rawText: names.map(([n]) => n).join(", "),
    mentions: names.map(([entityName, isTarget], i) => ({ entityName, position: i + 1, isTarget })),
  });

  it("keeps own questions out of the score but shows them, and lists each question", () => {
    const r = buildCheckResult({
      runId: "r",
      status: "completed",
      business: { name: "Copper Pot", town: "Olney" },
      promptsPerEngine: 3,
      engines: ["gemini"],
      kind: "local",
      questions: [
        { text: "q1", own: false },
        { text: "q2", own: false },
        { text: "mine", own: true },
      ],
      answers: [row("q1", [["Mill House", false], ["Copper Pot", true]]), row("q2", [["Mill House", false]]), row("mine", [["Copper Pot", true]])],
    });
    expect(r.summary?.answersOk).toBe(2);
    expect(r.summary?.mentionedIn).toBe(1);
    expect(r.progress.gemini).toEqual({ answered: 3, failed: 0, total: 3 });
    expect(Object.keys(r.progress)).toEqual(["gemini"]);
    expect(r.questions.map((q) => [q.text, q.position, q.own])).toEqual([
      ["q1", 2, false],
      ["q2", null, false],
      ["mine", 1, true],
    ]);
    expect(r.competitors[0]).toEqual({ name: "Mill House", mentions: 2 });
  });

  it("shows questions not yet answered as pending", () => {
    const r = buildCheckResult({
      runId: "r",
      status: "running",
      business: { name: "Copper Pot", town: "Olney" },
      promptsPerEngine: 2,
      engines: ["openai"],
      kind: "local",
      questions: [{ text: "q1", own: false }, { text: "q2", own: false }],
      answers: [],
    });
    expect(r.questions.every((q) => q.status === "pending")).toBe(true);
    expect(r.kind).toBe("local");
  });
});

describe("startFreeCheck with a general spec", () => {
  it("passes the vertical, spec and cache key to the store", async () => {
    const s: CheckStore = {
      countRequestsSince: vi.fn().mockResolvedValue(0),
      freeCheckSpendSince: vi.fn().mockResolvedValue(0),
      upsertBusiness: vi.fn().mockResolvedValue("b1"),
      findRecentFreeCheck: vi.fn().mockResolvedValue(null),
      createFreeCheckRun: vi.fn().mockResolvedValue("r1"),
      recordRequest: vi.fn().mockResolvedValue(undefined),
    };
    const spec = { questions: ten, engines: ["gemini" as const], profile: { kind: "local" as const, market: "GB" as const, category: "coffee shop", unique: null }, key: "k" };
    const business = { placeId: "web:x", name: "Copper Pot", address: "", town: "Olney", postcode: null, website: null, phone: null, rating: null, reviewCount: null, lat: null, lng: null };
    const res = await startFreeCheck(
      { business, vertical: "local", spec },
      {
        store: s,
        now: new Date("2026-12-17T12:00:00Z"),
        ipHash: "h",
        verifyHuman: async () => true,
        sendRunRequested: vi.fn().mockResolvedValue(undefined),
        limits: { perIpPerDay: 3, dailyBudgetPence: 5000, cacheDays: 7 },
      },
    );
    expect(res).toEqual({ ok: true, runId: "r1", cached: false });
    expect(s.upsertBusiness).toHaveBeenCalledWith(business, "local");
    expect((s.findRecentFreeCheck as ReturnType<typeof vi.fn>).mock.calls[0][2]).toBe("k");
    expect(s.createFreeCheckRun).toHaveBeenCalledWith("b1", spec);
  });
});

describe("cap message", () => {
  it("speaks as Michael and gives his email when it is set", async () => {
    const { capMessage } = await import("@/lib/checks/cap");
    const before = process.env.CONTACT_EMAIL;
    process.env.CONTACT_EMAIL = "hello@example.com";
    expect(capMessage()).toEqual({ error: "I've set a cap on this. If you're keen, email me at hello@example.com.", contactEmail: "hello@example.com" });
    delete process.env.CONTACT_EMAIL;
    expect(capMessage()).toEqual({ error: "I've set a cap on this. If you're keen, email me at info@askedfor.uk.", contactEmail: "info@askedfor.uk" });
    if (before !== undefined) process.env.CONTACT_EMAIL = before;
  });
});
