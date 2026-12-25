import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, CalendarClock, ClipboardList, Sparkles } from "lucide-react";
import { StatusChip } from "@/components/ui/StatusChip";
import { getViewer } from "@/lib/auth";
import { getProgramme, pathway } from "@/lib/content";
import { getStudentOverview } from "@/lib/student";

export const metadata: Metadata = { title: "Overview" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview />
    </Suspense>
  );
}

function Card({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-6 ${className}`}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[13px] font-semibold text-navy">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[12.5px] text-muted">{children}</p>;
}

const dt = (s: string) =>
  new Date(s).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

async function Overview() {
  const viewer = await getViewer();
  const data = await getStudentOverview(viewer.id);
  const current = data.enrolments[0];
  const learn = data.learning[0];
  const progress = current?.progress ?? 0;
  const stageState = (n: number) => learn?.stages.find((s) => s.stage === n)?.state;
  const activeStage = learn?.stages.find((s) => s.state === "active");
  const next = learn?.next;
  const activeApplication = data.applications.find((a) => a.status !== "rejected");
  const application = activeApplication ?? data.applications[0];

  const stats = [
    { v: data.enrolments.length, l: "Programmes enrolled" },
    { v: data.lessonsCompleted, l: "Lessons completed" },
    { v: data.pending.length, l: "Pending assignments" },
    { v: data.projects.filter((p) => p.verified).length, l: "Verified projects" },
  ];

  return (
    <div className="mx-auto max-w-[1180px] animate-fade-up space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[12px] text-muted">Overview</p>
          <h1 className="mt-1 font-display text-[30px] font-semibold tracking-[-0.035em] text-navy">
            Welcome{data.lessonsCompleted ? " back" : ""}, {viewer.firstName} 👋
          </h1>
          <p className="mt-1 text-[13px] text-slate">
            {current
              ? `${current.programme.title} · ${current.cohort.name}${next ? ` · Currently on ${next.moduleTitle}, ${next.title}` : ""}`
              : "Let's get you started on your pathway."}
          </p>
        </div>
        {!current && !activeApplication && <Link href="/enrol" className="btn btn-primary">Apply for a programme</Link>}
      </div>

      {application && !current && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-[12px] text-muted">Your application</p>
            <p className="mt-0.5 text-[14px] font-medium text-navy">{getProgramme(application.programme_slug)?.title ?? application.programme_slug}</p>
          </div>
          <StatusChip status={application.status} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.l} className="rounded-2xl border border-line bg-white p-5">
            <p className="font-display text-[30px] font-semibold leading-none tracking-[-0.04em] text-navy">{s.v}</p>
            <p className="mt-2 text-[12px] text-muted">{s.l}</p>
          </div>
        ))}
      </div>

      <Card title="Overall learning progress" action={<span className="font-display text-[20px] font-semibold tracking-[-0.03em] text-teal-dark">{progress}%</span>}>
        <div className="h-2 rounded-full bg-ice"><div className="h-full rounded-full bg-teal transition-all" style={{ width: `${progress}%` }} /></div>
        <ol className="mt-5 grid grid-cols-7 gap-2">
          {pathway.map((s) => {
            const st = stageState(s.stage);
            const state = st === "completed" ? "done" : st === "active" ? "active" : "locked";
            return (
              <li key={s.stage}>
                <div className={`h-1 rounded-full ${state === "done" ? "bg-teal" : state === "active" ? "bg-orange" : "bg-line"}`} />
                <p className={`mt-2 truncate text-[11px] ${state === "active" ? "font-semibold text-navy" : "text-muted"}`}>{s.area}</p>
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Upcoming online classes" action={<Link href="/dashboard/live-classes" className="text-[12px] text-teal-dark hover:underline">Timetable</Link>}>
          {data.classes.length ? (
            <ul className="divide-y divide-line">
              {data.classes.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ice text-teal-dark"><CalendarClock className="h-4 w-4" /></span>
                    <span><span className="block text-[13px] font-medium text-navy">{c.title}</span><span className="block text-[11.5px] text-muted">{dt(c.starts_at)}</span></span>
                  </span>
                  {c.meeting_url && <a href={`/dashboard/live-classes/${c.id}/join`} target="_blank" rel="noreferrer" className="btn btn-teal !h-8 !px-3 !text-[12px]">Join Class</a>}
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No classes scheduled yet. Your timetable appears here once you join a cohort.</Empty>
          )}
        </Card>

        <Card title="Pending assignments and deadlines" action={<Link href="/dashboard/assignments" className="text-[12px] text-teal-dark hover:underline">View all</Link>}>
          {data.pending.length ? (
            <ul className="divide-y divide-line">
              {data.pending.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600"><ClipboardList className="h-4 w-4" /></span>
                    <Link href={`/dashboard/assignments/${a.id}`} className="text-[13px] font-medium text-navy hover:underline">{a.title}</Link>
                  </span>
                  <span className="text-[11.5px] text-muted">{a.due_at ? `Due ${dt(a.due_at)}` : "No deadline"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing due. Nice work.</Empty>
          )}
        </Card>

        <Card title="Recent assessment results">
          {data.latestResult ? (
            <div>
              <p className="text-[13px] text-slate">
                Overall <span className="font-semibold text-navy">{data.latestResult.overall}/100</span>
                {data.latestResult.level && <> · {data.latestResult.level}</>}
              </p>
              <div className="mt-4 space-y-3">
                {Object.entries(data.latestResult.breakdown).map(([k, v]) => (
                  <div key={k}>
                    <div className="flex justify-between text-[12px]"><span>{k}</span><span className="text-muted">{v}%</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-ice"><div className="h-full rounded-full bg-teal" style={{ width: `${v}%` }} /></div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <Empty>Take the skills assessment so we can recommend where you should start.</Empty>
          )}
        </Card>

        <Card title="Recommended next">
          {(() => {
            const rec = !data.latestResult
              ? { title: "Take your skills assessment", body: "It takes about 15 minutes and only decides where you start.", href: "/dashboard/assessments", cta: "Start assessment" }
              : next
                ? { title: `Continue: ${next.title}`, body: `${activeStage?.area ?? "Your pathway"} · ${next.moduleTitle}`, href: `/dashboard/learning/${next.id}`, cta: "Open lesson" }
                : current
                  ? { title: "Work on your projects", body: "You're up to date with lessons. Turn what you've learned into a portfolio project.", href: "/dashboard/projects", cta: "Open projects" }
                  : activeApplication
                    ? { title: "Track your application", body: "Check your programme and cohort details.", href: "/dashboard/programmes", cta: "My programmes" }
                    : { title: "Apply for a programme", body: "Your learning pathway starts once you join a cohort.", href: "/enrol", cta: "Apply now" };
            return (
              <div className="flex items-start gap-4 rounded-xl bg-ice/70 p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-teal-dark"><Sparkles className="h-4 w-4" /></span>
                <div>
                  <p className="text-[13.5px] font-medium text-navy">{rec.title}</p>
                  <p className="mt-1 text-[12.5px] text-slate">{rec.body}</p>
                  <Link href={rec.href} className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-teal-dark">
                    {rec.cta} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })()}
        </Card>
      </div>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="mx-auto max-w-[1180px] space-y-6">
      <div className="h-16 w-72 animate-pulse rounded-xl bg-white" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-white" />)}</div>
      <div className="h-36 animate-pulse rounded-2xl bg-white" />
      <div className="grid gap-6 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-52 animate-pulse rounded-2xl bg-white" />)}</div>
    </div>
  );
}
