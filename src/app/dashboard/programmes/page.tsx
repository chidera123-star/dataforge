import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, CalendarDays, Clock, MonitorPlay } from "lucide-react";
import { Empty, Page, PageHeader, Pill, Progress, Skeleton } from "@/components/app/ui";
import { StatusChip } from "@/components/ui/StatusChip";
import { getViewer } from "@/lib/auth";
import { getProgramme, type ApplicationStatus } from "@/lib/content";
import { dateShort } from "@/lib/format";
import { getLearning } from "@/lib/student";
import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My Programmes" };

export default function ProgrammesPage() {
  return (
    <Page>
      <PageHeader eyebrow="My Programmes" title="My programmes" desc="Your enrolled courses, cohort details and where you are on each pathway." />
      <Suspense fallback={<Skeleton h={320} />}>
        <Programmes />
      </Suspense>
    </Page>
  );
}

async function Programmes() {
  const viewer = await getViewer();
  const supabase = await createClient();
  const [learning, apps, settings] = await Promise.all([
    getLearning(viewer.id),
    supabase.from("applications").select("id, programme_slug, status, created_at").order("created_at", { ascending: false }),
    getSettings(),
  ]);
  const enrolledSlugs = new Set(learning.map((l) => l.enrolment.programme.slug));
  const openApps = (apps.data ?? []).filter((a) => !enrolledSlugs.has(a.programme_slug));

  return (
    <>
      {learning.length === 0 && !openApps.some((a) => a.status !== "rejected") && (
        <Empty action={<Link href="/enrol" className="btn btn-primary">Apply for a programme</Link>}>
          You&apos;re not enrolled in a cohort yet. Once an administrator assigns you to a cohort, it appears here.
        </Empty>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {learning.map(({ enrolment: e, stages, next, totalLessons, doneLessons }) => (
          <article key={e.id} className="flex flex-col rounded-2xl border border-line bg-white p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] text-muted">{e.cohort.name}</p>
                <h2 className="mt-0.5 font-display text-[20px] font-semibold tracking-[-0.03em] text-navy">{e.programme.title}</h2>
              </div>
              <Pill tone="teal">Enrolled</Pill>
            </div>
            <dl className="mt-5 grid grid-cols-3 gap-3 text-[12px]">
              <div className="rounded-xl bg-mist p-3"><dt className="flex items-center gap-1.5 text-muted"><CalendarDays className="h-3 w-3" /> Starts</dt><dd className="mt-1 font-medium text-navy">{dateShort(e.cohort.starts_on)}</dd></div>
              <div className="rounded-xl bg-mist p-3"><dt className="flex items-center gap-1.5 text-muted"><Clock className="h-3 w-3" /> Duration</dt><dd className="mt-1 font-medium text-navy">{e.programme.duration ?? "—"}</dd></div>
              <div className="rounded-xl bg-mist p-3"><dt className="flex items-center gap-1.5 text-muted"><MonitorPlay className="h-3 w-3" /> Format</dt><dd className="mt-1 font-medium text-navy">{e.cohort.format ?? "100% online"}</dd></div>
            </dl>
            <div className="mt-5">
              <div className="flex justify-between text-[12px]"><span className="text-slate">{doneLessons} of {totalLessons} lessons</span><span className="font-semibold text-teal-dark">{e.progress}%</span></div>
              <Progress value={e.progress} className="mt-2" />
            </div>
            <ol className="mt-5 space-y-1.5">
              {stages.map((s) => (
                <li key={s.stage} className="flex items-center justify-between gap-3 text-[12.5px]">
                  <span className={s.state === "locked" ? "text-muted" : "text-ink"}>
                    <span className="mr-2 font-mono text-[11px] text-muted">{String(s.stage).padStart(2, "0")}</span>{s.area}
                  </span>
                  <Pill tone={s.state === "completed" ? "teal" : s.state === "active" ? "orange" : "neutral"}>
                    {s.state === "completed" ? "Completed" : s.state === "active" ? "Active" : "Locked"}
                  </Pill>
                </li>
              ))}
              {!stages.length && <li className="text-[12.5px] text-muted">Lessons for this programme are being published.</li>}
            </ol>
            <div className="mt-6 flex gap-2 border-t border-line pt-5">
              <Link href={next ? `/dashboard/learning/${next.id}` : `/dashboard/learning#${e.programme.slug}`} className="btn btn-teal">
                {next ? "Continue learning" : "Open materials"} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href={`/programmes/${e.programme.slug}`} className="btn btn-outline">Programme details</Link>
            </div>
          </article>
        ))}
      </div>

      {openApps.length > 0 && (
        <section className="rounded-2xl border border-line bg-white p-6">
          <h2 className="mb-4 text-[13px] font-semibold text-navy">Your applications</h2>
          <ul className="divide-y divide-line">
            {openApps.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                <span>
                  <span className="block text-[13px] font-medium text-navy">{getProgramme(a.programme_slug)?.title ?? a.programme_slug}</span>
                  {a.status === "enrolled" && <span className="block text-xs text-slate">Your cohort is awaiting confirmation. You don’t need to apply again.</span>}
                  <span className="block text-[11.5px] text-muted">Applied {dateShort(a.created_at)}</span>
                </span>
                <StatusChip status={a.status as ApplicationStatus} />
              </li>
            ))}
          </ul>
          {openApps.some((a) => a.status === "awaiting_payment") && settings.bank_details && (
            <div className="mt-4 rounded-xl bg-orange-50 p-4 text-[12.5px] text-navy">
              <p className="font-semibold">How to pay</p>
              <p className="mt-1 whitespace-pre-line">{settings.bank_details}</p>
              <p className="mt-2 text-slate">Use your full name as the reference. We&apos;ll confirm and enrol you once it arrives.</p>
            </div>
          )}
        </section>
      )}
    </>
  );
}
