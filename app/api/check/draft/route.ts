import { claudeDraftAsk, draftQuestions, mockDraftAsk, readSiteText } from "@/lib/checks/draft";
import { capMessage } from "@/lib/checks/cap";
import { DraftInput } from "@/lib/checks/general";
import { underLimit } from "@/lib/db/rate-limit";
import { serviceDb } from "@/lib/db/service";
import { env } from "@/lib/env";
import { clientIp, hashIp } from "@/lib/request";

/**
 * Draft a general free check: what the business is, what looks distinctive, and the questions to
 * ask. Called twice by the form (before and after "what's unique about you"). Each call reads the
 * homepage and costs well under 1p, but it is still capped per visitor.
 */
export async function POST(request: Request) {
  const parsed = DraftInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Some details are missing." }, { status: 400 });
  }
  const input = parsed.data;
  const e = env();
  if (!e.MOCK_ENGINES) {
    const ipHash = hashIp(clientIp(request.headers), e.IP_HASH_SALT);
    if (!(await underLimit(serviceDb(), ipHash, "draft", e.DRAFTS_PER_IP_PER_DAY, 24 * 60 * 60 * 1000))) {
      return Response.json({ ...capMessage(), code: "capped" }, { status: 429 });
    }
  }
  const draft = await draftQuestions(input, {
    readSite: e.MOCK_ENGINES ? async () => null : readSiteText,
    ask: e.MOCK_ENGINES ? mockDraftAsk(input) : claudeDraftAsk(e.ANALYSIS_MODEL),
  });
  return Response.json(draft);
}
