import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { Empty, Notice, Page, PageHeader, Panel, Pill, Progress, Skeleton } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { dateShort } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Assessments" };

const areaOrder = ["Data Fundamentals", "Excel", "SQL", "Power BI", "Python", "Analytical Thinking"];

/** Encouraging, pathway-ordered next steps (Flow Guide, section 6). */
function recommend(breakdown: Record<string, number>) {
  const areas = areaOrder.filter((a) => a in breakdown);
  const weak = areas.filter((a) => breakdown[a] < 50);
  const growing = areas.filter((a) => breakdown[a] >= 50 && breakdown[a] < 75);
  if (!weak.length && !growing.length) return "You have a strong foundation across the board. Move quickly through the early stages and focus your energy on real-world projects and your capstone.";
  const parts: string[] = [];
  if (weak[0]) parts.push(`start with ${weak[0]}`);
  if (growing[0]) parts.push(`strengthen ${growing[0]}`);
  const later = [...weak.slice(1), ...growing.slice(1)].sort((a, b) => areaOrder.indexOf(a) - areaOrder.indexOf(b));
  if (later.length) parts.push(`then progress to ${later.slice(0, 2).join(" and ")}`);
  const s = parts.join(", ");
  return s.charAt(0).toUpperCase() + s.slice(1) + ". Every stage of your pathway builds on the last, so you'll grow into these step by step.";
}

export default function AssessmentsPage({ searchParams }: PageProps<"/dashboard/assessments">) {
  return (
    <Page>
      <PageHeader eyebrow="Assessments" title="Skills assessment" desc="A placement tool, not a test you can fail. Your result decides where your pathway starts and what to focus on." />
      <Suspense fallback={<Skeleton h={480} />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/dashboard/assessments">["searchParams"] }) {
  const viewer = await getViewer();
  const { done } = await searchParams;
  const supabase = await createClient();
  const [{ data: results }, { data: qs }] = await Promise.all([
    supabase.from("assessment_results").select("id, overall, level, breakdown, taken_at").eq("student_id", viewer.id).order("taken_at", { ascending: false }),
    supabase.rpc("get_assessment"),
  ]);
  const latest = results?.[0];
  const questionCount = Array.isArray(qs) ? qs.length : 0;

  if (!latest) {
    return (
      <section className="rounded-2xl border border-line bg-white p-8 sm:p-10">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ice text-teal-dark"><Sparkles className="h-5 w-5" /></span>
        <h2 className="mt-5 font-display text-[22px] font-semibold tracking-[-0.03em] text-navy">Find your starting point</h2>
        <p className="mt-2 max-w-[560px] text-[13.5px] leading-relaxed text-slate">
          {questionCount || "A few"} short questions on data fundamentals, Excel, SQL, Power BI, Python and analytical thinking. There&apos;s no time limit and
          no pass or fail. Answer honestly and skip anything you don&apos;t know: that helps us place you well.
        </p>
        {questionCount ? (
          <Link href="/dashboard/assessments/take" className="btn btn-teal btn-lg mt-6">Start assessment <ArrowRight className="h-4 w-4" /></Link>
        ) : (
          <p className="mt-6 text-[12.5px] text-muted">The assessment isn&apos;t open yet. Check back soon.</p>
        )}
      </section>
    );
  }

  const breakdown = latest.breakdown as Record<string, number>;
  const areas = areaOrder.filter((a) => a in breakdown).concat(Object.keys(breakdown).filter((a) => !areaOrder.includes(a)));

  return (
    <>
      {done && <Notice>Assessment complete. Here&apos;s your performance report and recommended next steps.</Notice>}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Performance report" action={<span className="text-[11.5px] text-muted">{dateShort(latest.taken_at)}</span>}>
          <div className="flex items-end gap-3">
            <p className="font-display text-[48px] font-semibold leading-none tracking-[-0.05em] text-navy">{latest.overall}<span className="text-[20px] text-muted">/100</span></p>
            {latest.level && <Pill tone="teal">{latest.level}</Pill>}
          </div>
          <div className="mt-6 space-y-3.5">
            {areas.map((k) => (
              <div key={k}>
                <div className="flex justify-between text-[12.5px]"><span className="text-ink">{k}</span><span className="text-muted">{breakdown[k]}%</span></div>
                <Progress value={breakdown[k]} className="mt-1.5" />
              </div>
            ))}
          </div>
        </Panel>
        <div className="space-y-6">
          <section className="rounded-2xl bg-navy p-6 text-white">
            <p className="eyebrow !text-teal-light">Recommended next step</p>
            <p className="mt-3 text-[14px] leading-relaxed">{recommend(breakdown)}</p>
            <Link href="/dashboard/learning" className="btn btn-primary mt-5">Open my pathway <ArrowRight className="h-3.5 w-3.5" /></Link>
          </section>
          <Notice>A beginner result is a starting point, not a judgement. Many of our strongest analysts started at zero.</Notice>
        </div>
      </div>

      <Panel title="History" action={questionCount > 0 && <Link href="/dashboard/assessments/take" className="text-[12px] text-teal-dark hover:underline">Retake assessment</Link>}>
        {results && results.length > 0 ? (
          <ul className="divide-y divide-line">
            {results.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-3 text-[13px]">
                <span className="text-slate">{dateShort(r.taken_at)}</span>
                <span className="flex items-center gap-3"><span className="font-medium text-navy">{r.overall}/100</span>{r.level && <Pill>{r.level}</Pill>}</span>
              </li>
            ))}
          </ul>
        ) : <Empty>No results yet.</Empty>}
      </Panel>
    </>
  );
}
