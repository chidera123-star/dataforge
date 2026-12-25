import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { addCohortInstructor, deleteCohort, removeCohortInstructor } from "@/app/actions/admin";
import { CohortForm } from "@/components/app/admin-forms";
import { Submit } from "@/components/app/forms";
import { Avatar, Empty, Page, PageHeader, Panel, Progress, Skeleton, Stats, Table, TableEmpty, Td } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getPeople, personName } from "@/lib/admin";
import { dateTime, one, type One } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Cohort" };

export default function CohortPage({ params }: PageProps<"/admin/cohorts/[id]">) {
  return (
    <Page>
      <Suspense fallback={<Skeleton h={720} />}>
        <Cohort params={params} />
      </Suspense>
    </Page>
  );
}

async function Cohort({ params }: { params: PageProps<"/admin/cohorts/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: c } = await supabase.from("cohorts").select("id, name, starts_on, ends_on, format, enrolment_open, programme:programmes(id, title)").eq("id", id).maybeSingle();
  if (!c) notFound();
  const programme = one(c.programme as One<{ id: string; title: string }>)!;

  const [instructors, staff, enr, classes, assignments] = await Promise.all([
    getPeople("instructor"),
    supabase.from("cohort_instructors").select("instructor_id").eq("cohort_id", id),
    supabase.from("enrolments").select("id, progress, student:profiles(id, full_name, email, avatar_url)").eq("cohort_id", id),
    supabase.from("live_classes").select("id, title, starts_at").eq("cohort_id", id).order("starts_at"),
    supabase.from("assignments").select("id").eq("cohort_id", id),
  ]);
  type S = { id: string; full_name: string | null; email: string | null; avatar_url: string | null };
  const students = (enr.data ?? []).map((e) => ({ id: e.id, progress: e.progress, s: one(e.student as One<S>)! })).filter((e) => e.s);
  const studentIds = students.map((e) => e.s.id);
  const classIds = (classes.data ?? []).map((x) => x.id);
  const assignmentIds = (assignments.data ?? []).map((x) => x.id);
  const now = new Date().toISOString();
  const held = (classes.data ?? []).filter((x) => x.starts_at < now);

  const [att, subs, verified] = studentIds.length
    ? await Promise.all([
        classIds.length ? supabase.from("attendance").select("student_id, live_class_id").in("live_class_id", classIds) : Promise.resolve({ data: [] as { student_id: string; live_class_id: string }[] }),
        assignmentIds.length ? supabase.from("submissions").select("student_id").in("assignment_id", assignmentIds) : Promise.resolve({ data: [] as { student_id: string }[] }),
        supabase.from("portfolio_projects").select("student_id").in("student_id", studentIds).eq("verified", true),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const countBy = (rows: { student_id: string }[] | null) => {
    const m = new Map<string, number>();
    (rows ?? []).forEach((r) => m.set(r.student_id, (m.get(r.student_id) ?? 0) + 1));
    return m;
  };
  const attBy = countBy(att.data), subBy = countBy(subs.data), verBy = countBy(verified.data);
  const assigned = new Set((staff.data ?? []).map((s) => s.instructor_id));
  const avg = students.length ? Math.round(students.reduce((n, e) => n + e.progress, 0) / students.length) : 0;
  const attRate = students.length && held.length ? Math.round(((att.data ?? []).length / (students.length * held.length)) * 100) : null;

  return (
    <>
      <PageHeader
        eyebrow="Cohort"
        back={{ href: `/admin/programmes/${programme.id}`, label: programme.title }}
        title={c.name}
        desc={programme.title}
        action={
          <>
            <Link href={`/admin/notifications?audience=cohort:${c.id}`} className="btn btn-outline">Send announcement</Link>
            <Link href={`/admin/reports?cohort=${c.id}`} className="btn btn-outline">Report</Link>
          </>
        }
      />
      <Stats
        items={[
          { v: students.length, l: "Students" },
          { v: `${avg}%`, l: "Average progress" },
          { v: attRate == null ? "—" : `${attRate}%`, l: `Attendance · ${held.length} classes held` },
          { v: students.filter((e) => e.progress >= 100).length, l: "Completed" },
        ]}
      />
      <Table head={["Student", "Progress", "Attendance", "Submissions", "Verified projects"]} minWidth={720} empty={!students.length && <TableEmpty>No students yet. Enrol approved applicants from the Applications page.</TableEmpty>}>
        {students.map((e) => (
          <tr key={e.id} className="hover:bg-mist/50">
            <Td>
              <Link href={`/admin/students/${e.s.id}`} className="flex items-center gap-2.5">
                <Avatar name={personName(e.s)} url={e.s.avatar_url} size={28} />
                <span className="font-medium text-navy hover:underline">{personName(e.s)}</span>
              </Link>
            </Td>
            <Td><div className="flex w-[140px] items-center gap-2"><Progress value={e.progress} className="flex-1" /><span className="text-[11.5px] text-muted">{e.progress}%</span></div></Td>
            <Td className="text-slate">{held.length ? `${attBy.get(e.s.id) ?? 0}/${held.length}` : "—"}</Td>
            <Td className="text-slate">{subBy.get(e.s.id) ?? 0}/{assignmentIds.length}</Td>
            <Td className="text-slate">{verBy.get(e.s.id) ?? 0}</Td>
          </tr>
        ))}
      </Table>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Instructors">
          {assigned.size ? (
            <ul className="divide-y divide-line">
              {instructors.filter((i) => assigned.has(i.id)).map((i) => (
                <li key={i.id} className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-2.5 text-[13px] text-navy"><Avatar name={personName(i)} url={i.avatar_url} size={28} />{personName(i)}</span>
                  <form action={removeCohortInstructor}>
                    <input type="hidden" name="cohort_id" value={c.id} />
                    <input type="hidden" name="instructor_id" value={i.id} />
                    <Submit>Remove</Submit>
                  </form>
                </li>
              ))}
            </ul>
          ) : <Empty>No instructors assigned.</Empty>}
          <form action={addCohortInstructor} className="mt-4 flex gap-2">
            <input type="hidden" name="cohort_id" value={c.id} />
            <select name="instructor_id" required defaultValue="" className="field !h-9">
              <option value="" disabled>{instructors.length ? "Add an instructor…" : "No instructors yet: add them on the Instructors page"}</option>
              {instructors.filter((i) => !assigned.has(i.id)).map((i) => <option key={i.id} value={i.id}>{personName(i)}</option>)}
            </select>
            <Submit className="btn btn-dark !h-9 shrink-0">Assign</Submit>
          </form>
        </Panel>
        <Panel title="Timetable" action={<Link href={`/admin/live-classes?cohort=${c.id}`} className="text-[12px] text-orange-600 hover:underline">Manage classes</Link>}>
          {classes.data?.length ? (
            <ul className="divide-y divide-line text-[12.5px]">
              {classes.data.slice(-6).map((x) => (
                <li key={x.id} className="flex justify-between gap-3 py-2"><span className="text-ink">{x.title}</span><span className={x.starts_at < now ? "text-muted" : "text-slate"}>{dateTime(x.starts_at)}</span></li>
              ))}
            </ul>
          ) : <Empty>No classes scheduled.</Empty>}
        </Panel>
      </div>

      <Panel title="Cohort settings">
        <CohortForm programmeId={programme.id} c={c} />
        <form action={deleteCohort} className="mt-6 border-t border-line pt-5">
          <input type="hidden" name="id" value={c.id} />
          <Submit className="btn btn-ghost !px-0 !text-error" confirm={`Delete ${c.name}? This removes its enrolments, classes and assignments. This can't be undone.`}>Delete cohort</Submit>
        </form>
      </Panel>
    </>
  );
}
