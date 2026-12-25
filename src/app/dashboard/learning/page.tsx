import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2, Circle, Lock, PlayCircle } from "lucide-react";
import { Empty, Page, PageHeader, Pill, Progress, Skeleton } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { getLearning } from "@/lib/student";

export const metadata: Metadata = { title: "Learning Materials" };

export default function LearningPage() {
  return (
    <Page>
      <PageHeader eyebrow="Learning Materials" title="Learning materials" desc="Lessons, videos, datasets and downloads for each stage of your pathway. Finish a stage to unlock the next." />
      <Suspense fallback={<Skeleton h={480} />}>
        <Learning />
      </Suspense>
    </Page>
  );
}

async function Learning() {
  const viewer = await getViewer();
  const learning = await getLearning(viewer.id);
  if (!learning.length) return <Empty>Your lessons appear here once you&apos;re enrolled in a cohort.</Empty>;

  return (
    <div className="space-y-10">
      {learning.map(({ enrolment: e, stages, next, totalLessons, doneLessons }) => (
        <section key={e.id} id={e.programme.slug} className="scroll-mt-24">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-[20px] font-semibold tracking-[-0.03em] text-navy">{e.programme.title}</h2>
              <p className="text-[12px] text-muted">{doneLessons} of {totalLessons} lessons complete</p>
            </div>
            {next && <Link href={`/dashboard/learning/${next.id}`} className="btn btn-teal"><PlayCircle className="h-4 w-4" /> Continue: {next.title}</Link>}
          </div>
          <Progress value={totalLessons ? (doneLessons / totalLessons) * 100 : 0} className="mt-4" />

          {!stages.length && <div className="mt-5"><Empty>Lessons for this programme are being published. Check back soon.</Empty></div>}

          <div className="mt-6 space-y-4">
            {stages.map((s) => (
              <div key={s.stage} className={`rounded-2xl border bg-white ${s.state === "active" ? "border-teal/40" : "border-line"}`}>
                <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
                  <div className="flex items-center gap-3">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-lg font-mono text-[12px] ${s.state === "completed" ? "bg-teal text-white" : s.state === "active" ? "bg-orange text-navy" : "bg-mist text-muted"}`}>
                      {s.stage}
                    </span>
                    <div>
                      <p className="text-[13.5px] font-semibold text-navy">{s.area}</p>
                      <p className="text-[11.5px] text-muted">{s.outcome} · {s.done}/{s.total} lessons</p>
                    </div>
                  </div>
                  <Pill tone={s.state === "completed" ? "teal" : s.state === "active" ? "orange" : "neutral"}>
                    {s.state === "completed" ? "Completed" : s.state === "active" ? "Active" : "Locked"}
                  </Pill>
                </div>
                <div className="divide-y divide-line">
                  {s.modules.map((m) => (
                    <div key={m.id} className="px-6 py-4">
                      <p className="eyebrow !text-[10px]">{m.title}</p>
                      <ul className="mt-2">
                        {m.lessons.map((l) => {
                          const Icon = s.state === "locked" ? Lock : l.done ? CheckCircle2 : Circle;
                          const inner = (
                            <>
                              <Icon className={`h-3.5 w-3.5 shrink-0 ${l.done ? "text-teal" : "text-muted"}`} />
                              <span className="flex-1">{l.title}</span>
                              {l.duration_min && <span className="text-[11px] text-muted">{l.duration_min} min</span>}
                            </>
                          );
                          return (
                            <li key={l.id}>
                              {s.state === "locked" ? (
                                <span className="flex items-center gap-3 py-1.5 text-[12.5px] text-muted">{inner}</span>
                              ) : (
                                <Link href={`/dashboard/learning/${l.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-1.5 text-[12.5px] text-ink hover:bg-mist">{inner}</Link>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
