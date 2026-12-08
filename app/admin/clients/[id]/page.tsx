import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { dateUK, pounds } from "@/components/admin/nav";
import { FIX_TEMPLATES } from "@/lib/fix-templates";
import { requireAdmin } from "@/lib/supabase/server";
import { addFix, draftMonthlyNow, inviteClientUser, requestFixDrafts, startRun, updateCompetitors, updatePrompts } from "../../actions";

const box = "rounded-card border border-border p-4";
const btn = "rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground";
const field = "mt-1 w-full rounded-lg border border-border px-2 py-1 text-sm";

async function Client({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await requireAdmin();
  const { data: c } = await db.from("client_overview").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();
  const [prompts, competitors, runs, fixes, users] = await Promise.all([
    db.from("prompt").select("template_text").eq("client_id", id).eq("active", true).order("created_at"),
    db.from("competitor").select("name, website").eq("client_id", id).order("name"),
    db.from("run").select("id, type, status, created_at, api_cost_pence").eq("business_id", c.business_id).order("created_at", { ascending: false }).limit(20),
    db.from("fix_log").select("id, title, notes, done_at").eq("client_id", id).order("done_at", { ascending: false }),
    db.from("client_user").select("email").eq("client_id", id),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{c.business_name}</h1>
        <p className="text-muted-foreground">
          {c.town} · {c.plan} · {c.status} · client since {dateUK(c.started_at)} · AI cost this month {pounds(c.cost_this_month_pence)}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className={box}>
          <h2 className="font-semibold">Runs</h2>
          <form action={startRun} className="mt-2">
            <input type="hidden" name="clientId" value={id} />
            <button className={btn}>{runs.data?.some((r) => r.type === "baseline") ? "Run tracking now" : "Start baseline run"}</button>
          </form>
          <ul className="mt-3 space-y-1 text-sm">
            {(runs.data ?? []).map((r) => (
              <li key={r.id} className="flex justify-between">
                <span>
                  {dateUK(r.created_at)} · {r.type}
                </span>
                <span className="text-muted-foreground">
                  {r.status} · {pounds(r.api_cost_pence)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className={box}>
          <h2 className="font-semibold">Fix templates</h2>
          <p className="mt-1 text-sm text-muted-foreground">Schema, FAQ page, review requests and profile text, filled in for this clinic.</p>
          <Link href={`/admin/clients/${id}/library`} className={`${btn} mt-2 inline-block`}>Open fix templates</Link>
        </section>

        <section className={box}>
          <h2 className="font-semibold">Monthly report</h2>
          <p className="mt-1 text-sm text-muted-foreground">Drafted automatically on the 1st. Make last month&apos;s now if you need it sooner.</p>
          <form action={draftMonthlyNow} className="mt-2">
            <input type="hidden" name="clientId" value={id} />
            <button className={btn}>Draft last month&apos;s report</button>
          </form>
        </section>

        <section className={box}>
          <h2 className="font-semibold">AI fix drafts</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Claude drafts this clinic&apos;s fixes on the 1st from its latest tracking run. Approve them on the Fix drafts page.
          </p>
          <form action={requestFixDrafts} className="mt-2">
            <input type="hidden" name="clientId" value={id} />
            <button className={btn}>Draft fixes now</button>
          </form>
        </section>

        <section className={box}>
          <h2 className="font-semibold">Client logins</h2>
          <ul className="mt-2 text-sm">{(users.data ?? []).map((u) => <li key={u.email}>{u.email}</li>)}</ul>
          <form action={inviteClientUser} className="mt-3 flex gap-2">
            <input type="hidden" name="clientId" value={id} />
            <input name="email" type="email" required placeholder="manager@clinic.co.uk" className={field} />
            <button className={btn}>Invite</button>
          </form>
        </section>

        <section className={box}>
          <h2 className="font-semibold">Tracked prompts ({prompts.data?.length ?? 0})</h2>
          <form action={updatePrompts} className="mt-2 space-y-2">
            <input type="hidden" name="clientId" value={id} />
            <textarea name="prompts" rows={12} defaultValue={(prompts.data ?? []).map((p) => p.template_text).join("\n")} className={field} />
            <button className={btn}>Save prompts</button>
          </form>
        </section>

        <section className={box}>
          <h2 className="font-semibold">Competitors</h2>
          <form action={updateCompetitors} className="mt-2 space-y-2">
            <input type="hidden" name="clientId" value={id} />
            <textarea
              name="competitors"
              rows={6}
              placeholder="Name | website"
              defaultValue={(competitors.data ?? []).map((x) => (x.website ? `${x.name} | ${x.website}` : x.name)).join("\n")}
              className={field}
            />
            <button className={btn}>Save competitors</button>
          </form>
        </section>
      </div>

      <section className={box}>
        <h2 className="font-semibold">Fix log</h2>
        <form action={addFix} className="mt-2 grid gap-2 md:grid-cols-[1fr_1fr_2fr_auto]">
          <input type="hidden" name="clientId" value={id} />
          <select name="templateKey" className={field}>
            {FIX_TEMPLATES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.title}
              </option>
            ))}
          </select>
          <input name="title" placeholder="Custom title (optional)" className={field} />
          <input name="notes" placeholder="Notes" className={field} />
          <button className={btn}>Add</button>
        </form>
        <ul className="mt-3 space-y-1 text-sm">
          {(fixes.data ?? []).map((f) => (
            <li key={f.id}>
              <span className="text-muted-foreground">{dateUK(f.done_at)}</span> · {f.title}
              {f.notes && <span className="text-muted-foreground"> · {f.notes}</span>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function ClientAdminPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Client params={params} />
    </Suspense>
  );
}
