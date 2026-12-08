import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ENGINE_LABELS } from "@/lib/checks/result";
import { loadRunAnswers } from "@/lib/db/dashboard-store";
import { requireClientUser } from "@/lib/supabase/server";

async function Prompt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, clientId } = await requireClientUser();
  const [p, c] = await Promise.all([
    db.from("prompt").select("id, template_text").eq("id", id).eq("client_id", clientId).maybeSingle(),
    db.from("client_overview").select("town, last_run_id").eq("id", clientId).single(),
  ]);
  if (!p.data || !c.data) notFound();
  const answers = c.data.last_run_id ? await loadRunAnswers(db, c.data.last_run_id, id) : [];

  return (
    <div className="space-y-6">
      <Link href="/app" className="text-sm text-muted-foreground hover:underline">← Back to overview</Link>
      <h1 className="text-2xl font-semibold">“{p.data.template_text.replaceAll("{town}", c.data.town)}”</h1>
      {answers.length === 0 && <p className="text-muted-foreground">This question hasn&apos;t been asked in a finished run yet.</p>}
      {answers.map((a) => {
        const you = a.mentions.find((m) => m.isTarget);
        return (
          <section key={a.id} className="rounded-card border border-border p-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-semibold">{ENGINE_LABELS[a.engine]}</h2>
              <span className="text-sm text-muted-foreground">
                {a.status !== "ok" ? "Didn't answer this week" : you ? `You were named #${you.position}` : "You weren't named"}
              </span>
            </div>
            {a.mentions.length > 0 && (
              <ol className="mt-2 list-decimal pl-5 text-sm">
                {a.mentions.map((m) => (
                  <li key={`${m.position}-${m.entityName}`} className={m.isTarget ? "font-semibold" : ""}>{m.entityName}</li>
                ))}
              </ol>
            )}
            {a.searchQueries.length > 0 && (
              <div className="mt-3 text-sm">
                <p className="text-muted-foreground">Searched the web for:</p>
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {a.searchQueries.map((q) => (
                    <li key={q} className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs">
                      {q}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {a.rawText && (
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-muted-foreground">Read the full answer</summary>
                <p className="mt-2 whitespace-pre-wrap">{a.rawText}</p>
                {a.citations.length > 0 && (
                  <ul className="mt-2 text-muted-foreground">
                    {a.citations.map((s) => (
                      <li key={s.url}>
                        <a href={s.url} rel="noopener noreferrer nofollow" target="_blank" className="hover:underline">{s.title || s.url}</a>
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            )}
          </section>
        );
      })}
    </div>
  );
}

export default function PromptPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Prompt params={params} />
    </Suspense>
  );
}
