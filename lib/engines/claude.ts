import Anthropic from "@anthropic-ai/sdk";
import { cleanCitations, cleanQueries, type EngineAdapter, EngineError, kindFromStatus } from "./types";

/**
 * Claude through the Messages API with Anthropic's web search tool, located in the business's town,
 * which is the nearest we can get to a patient asking in the Claude app.
 */
const MAX_RESUMES = 4;

export function createClaudeAdapter(opts: {
  apiKey: string;
  model: string;
  costPence: number;
  client?: Anthropic;
}): EngineAdapter {
  const client = opts.client ?? new Anthropic({ apiKey: opts.apiKey, timeout: 90_000, maxRetries: 0 });
  return {
    id: "claude",
    async ask(prompt, loc) {
      const tools: Anthropic.ToolUnion[] = [
        {
          type: "web_search_20260318",
          name: "web_search",
          max_uses: 5,
          user_location: { type: "approximate", city: loc.town, country: loc.country, timezone: "Europe/London" },
        },
      ];
      const messages: Anthropic.MessageParam[] = [{ role: "user", content: prompt }];
      let container: string | undefined;
      try {
        for (let i = 0; ; i++) {
          const res = await client.messages.create({
            model: opts.model,
            max_tokens: 4000,
            tools,
            messages,
            ...(container ? { container } : {}),
          });
          container = res.container?.id ?? container;
          if (res.stop_reason === "pause_turn" && i < MAX_RESUMES) {
            // A long web-search turn paused: send it back unchanged and the server carries on.
            messages.push({ role: "assistant", content: res.content });
            continue;
          }
          if (res.stop_reason === "pause_turn")
            throw new EngineError("claude", "timeout", "turn still paused after resumes");
          if (res.stop_reason === "refusal") throw new EngineError("claude", "refused", "model refused", false);
          const earlier = messages.slice(1).flatMap((m) => (Array.isArray(m.content) ? m.content : []));
          return parseClaudeMessage(res, opts, earlier);
        }
      } catch (err) {
        if (err instanceof EngineError) throw err;
        if (err instanceof Anthropic.APIError && typeof err.status === "number") {
          throw new EngineError("claude", kindFromStatus(err.status), err.message.slice(0, 200));
        }
        if (err instanceof Anthropic.APIConnectionTimeoutError)
          throw new EngineError("claude", "timeout", "no response");
        throw new EngineError("claude", "unavailable", err instanceof Error ? err.message : String(err));
      }
    },
  };
}

interface TextLike {
  type: string;
  name?: string;
  input?: { query?: unknown };
  text?: string;
  citations?: { type: string; url?: string; title?: string | null }[] | null;
}

/**
 * Join the text blocks (the answer), and collect the web pages Claude cited and the searches it ran.
 * `earlier` holds the content of paused turns, whose searches count too.
 */
export function parseClaudeMessage(
  msg: { model?: string; content: unknown[] },
  opts: { model: string; costPence: number },
  earlier: unknown[] = [],
) {
  const blocks = msg.content as TextLike[];
  const searchQueries = cleanQueries(
    ([...earlier, ...msg.content] as TextLike[])
      .filter((b) => b.type === "server_tool_use" && b.name === "web_search")
      .map((b) => b.input?.query),
  );
  const textBlocks = blocks.filter((b) => b.type === "text" && typeof b.text === "string");
  const text = textBlocks
    .map((b) => b.text)
    .join("")
    .trim();
  if (!text) throw new EngineError("claude", "bad_response", "empty answer");
  const citations = cleanCitations(
    textBlocks.flatMap((b) =>
      (b.citations ?? [])
        .filter((c) => c.type === "web_search_result_location" && c.url)
        .map((c) => ({ url: c.url!, title: c.title })),
    ),
  );
  return { text, citations, searchQueries, model: msg.model ?? opts.model, costPence: opts.costPence };
}
