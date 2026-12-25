import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { Empty, Page, PageHeader, Pill, Skeleton, StatePill, Stats } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { getEnrolments } from "@/lib/student";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Assignments" };

export default function AssignmentsPage() {
  return (
    <Page>
      <PageHeader eyebrow="Assignments" title="Assignments" desc="Download the dataset, complete the task, upload your work and read your instructor's feedback." />
      <Suspense fallback={<Skeleton h={420} />}>
        <Assignments />
      </Suspense>
    </Page>
  );
}

async function Assignments() {
  const viewer = await getViewer();
  const enrolments = await getEnrolments(viewer.id);
  const cohortIds = enrolments.map((e) => e.cohort.id);
  if (!cohortIds.length) return <Empty>Assignments appear here once you join a cohort.</Empty>;

  const supabase = await createClient();
  const [{ data: assignments }, { data: subs }] = await Promise.all([
    supabase.from("assignments").select("id, title, due_at, cohort_id").in("cohort_id", cohortIds).order("due_at", { nullsFirst: false }),
    supabase.from("submissions").select("assignment_id, status, grade, submitted_at").eq("student_id", viewer.id),
  ]);
  const byId = new Map((subs ?? []).map((s) => [s.assignment_id, s]));
  const now = new Date().toISOString();
  const rows = (assignments ?? []).map((a) => ({ ...a, sub: byId.get(a.id) }));
  const todo = rows.filter((r) => !r.sub || r.sub.status === "revision_requested");
  const graded = rows.filter((r) => r.sub?.grade != null);
  const avg = graded.length ? Math.round(graded.reduce((n, r) => n + Number(r.sub!.grade), 0) / graded.length) : null;

  return (
    <>
      <Stats
        items={[
          { v: rows.length, l: "Assignments set" },
          { v: todo.length, l: "To do", hot: todo.some((r) => r.due_at && r.due_at < now) },
          { v: rows.filter((r) => r.sub && r.sub.status !== "revision_requested").length, l: "Submitted" },
          { v: avg == null ? "—" : `${avg}%`, l: "Average grade" },
        ]}
      />
      {rows.length ? (
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {rows.map((a) => {
            const overdue = !a.sub && a.due_at && a.due_at < now;
            return (
              <Link key={a.id} href={`/dashboard/assignments/${a.id}`} className="flex flex-col justify-between gap-2 px-6 py-4 transition-colors hover:bg-mist/60 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[13.5px] font-medium text-navy">{a.title}</p>
                  <p className={`text-[12px] ${overdue ? "text-error" : "text-muted"}`}>{a.due_at ? `Due ${dateTime(a.due_at)}` : "No deadline"}{overdue ? " · overdue" : ""}</p>
                </div>
                <div className="flex items-center gap-3">
                  {a.sub?.grade != null && <span className="font-display text-[16px] font-semibold text-navy">{Number(a.sub.grade)}%</span>}
                  {a.sub ? <StatePill status={a.sub.status} /> : <Pill tone={overdue ? "error" : "warning"}>{overdue ? "Overdue" : "To do"}</Pill>}
                  <ArrowRight className="h-3.5 w-3.5 text-muted" />
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <Empty>No assignments yet. Your instructor will post them here.</Empty>
      )}
    </>
  );
}
