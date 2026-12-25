import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { respondMentorship, setMentor, setRole } from "@/app/actions/admin";
import { AddStaffForm } from "@/components/app/AddStaffForm";
import { ActionForm, ActionSubmit, Submit } from "@/components/app/forms";
import { Avatar, Empty, Page, PageHeader, Panel, Skeleton, StatePill } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getPeople, personName } from "@/lib/admin";
import { dateTime, toLocalInput } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mentors" };

export default function MentorsPage() {
  return (
    <Page>
      <PageHeader eyebrow="Admin" title="Mentorship" desc="Pair students with mentors and handle session requests and questions." />
      <Suspense fallback={<Skeleton h={640} />}>
        <Mentors />
      </Suspense>
    </Page>
  );
}

async function Mentors() {
  await requireAdmin();
  const supabase = await createClient();
  const [mentors, students, { data: links }, { data: requests }] = await Promise.all([
    getPeople("mentor"),
    getPeople("student"),
    supabase.from("mentor_assignments").select("student_id, mentor_id"),
    supabase
      .from("mentorship_requests")
      .select("id, kind, subject, message, preferred_at, status, response, scheduled_at, meeting_url, created_at, student_id, mentor_id")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  const people = new Map([...students, ...mentors].map((p) => [p.id, p]));
  const linked = new Map((links ?? []).map((l) => [l.student_id, l.mentor_id]));
  const unpaired = students.filter((s) => !linked.has(s.id));
  const open = (requests ?? []).filter((r) => r.status === "open" || r.status === "scheduled");
  const closed = (requests ?? []).filter((r) => r.status === "answered" || r.status === "closed");

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-6">
        <Panel title={`Requests needing attention · ${open.length}`}>
          {open.length ? (
            <ul className="space-y-3">
              {open.map((r) => {
                const s = people.get(r.student_id);
                return (
                  <li key={r.id} className="rounded-xl border border-line p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[13px] font-medium text-navy">{r.subject}</p>
                        <p className="text-[11.5px] text-muted">
                          {r.kind === "session" ? "Session request" : "Question"} from <Link href={`/admin/students/${r.student_id}`} className="hover:underline">{personName(s)}</Link> · {dateTime(r.created_at)}
                          {r.mentor_id ? ` · mentor ${personName(people.get(r.mentor_id))}` : " · no mentor"}
                        </p>
                      </div>
                      <StatePill status={r.status} />
                    </div>
                    {r.message && <p className="mt-2 whitespace-pre-line text-[12.5px] text-slate">{r.message}</p>}
                    {r.preferred_at && <p className="mt-1 text-[12px] text-slate">Preferred time: {dateTime(r.preferred_at)}</p>}
                    <details className="mt-3">
                      <summary className="cursor-pointer text-[12px] font-medium text-orange-600">Respond</summary>
                      <ActionForm action={respondMentorship} className="mt-3 space-y-3">
                        <input type="hidden" name="id" value={r.id} />
                        <textarea name="response" rows={3} defaultValue={r.response ?? ""} placeholder="Your reply to the student" className="field" />
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="block"><span className="field-label">Session time (WAT)</span><input name="scheduled_at" type="datetime-local" defaultValue={toLocalInput(r.scheduled_at ?? r.preferred_at)} className="field" /></label>
                          <label className="block"><span className="field-label">Meeting link</span><input name="meeting_url" type="url" defaultValue={r.meeting_url ?? ""} className="field" /></label>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {r.kind === "session" && <ActionSubmit className="btn btn-dark !h-8 !text-[12px]" name="status" value="scheduled">Confirm session</ActionSubmit>}
                          <ActionSubmit className="btn btn-outline !h-8 !text-[12px]" name="status" value="answered">Send reply</ActionSubmit>
                          <ActionSubmit className="btn btn-ghost !h-8 !text-[12px]" name="status" value="closed">Close</ActionSubmit>
                        </div>
                      </ActionForm>
                    </details>
                  </li>
                );
              })}
            </ul>
          ) : <Empty>No open requests.</Empty>}
        </Panel>

        <Panel title="Mentors and their students">
          {mentors.length ? (
            <ul className="divide-y divide-line">
              {mentors.map((m) => {
                const mine = students.filter((s) => linked.get(s.id) === m.id);
                return (
                  <li key={m.id} className="py-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-3">
                        <Avatar name={personName(m)} url={m.avatar_url} size={32} />
                        <span><span className="block text-[13px] font-medium text-navy">{personName(m)}</span><span className="block text-[11.5px] text-muted">{mine.length} student{mine.length === 1 ? "" : "s"}</span></span>
                      </span>
                      <form action={setRole}>
                        <input type="hidden" name="id" value={m.id} />
                        <input type="hidden" name="role" value="student" />
                        <Submit confirm={`Remove mentor access from ${personName(m)}?`}>Remove role</Submit>
                      </form>
                    </div>
                    {mine.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 pl-11">
                        {mine.map((s) => <Link key={s.id} href={`/admin/students/${s.id}`} className="rounded-md border border-line px-2 py-0.5 text-[11px] text-slate hover:border-navy">{personName(s)}</Link>)}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : <Empty>No mentors yet. Add one on the right.</Empty>}
        </Panel>

        {closed.length > 0 && (
          <Panel title="Recently answered">
            <ul className="divide-y divide-line text-[12.5px]">
              {closed.slice(0, 10).map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5"><span className="text-ink">{r.subject} <span className="text-muted">· {personName(people.get(r.student_id))}</span></span><StatePill status={r.status} /></li>
              ))}
            </ul>
          </Panel>
        )}
      </div>

      <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <Panel title="Pair a student with a mentor">
          {mentors.length ? (
            <form action={setMentor} className="space-y-3">
              <label className="block">
                <span className="field-label">Student {unpaired.length > 0 && <span className="text-muted">({unpaired.length} without a mentor)</span>}</span>
                <select name="student_id" required defaultValue="" className="field">
                  <option value="" disabled>Choose…</option>
                  {unpaired.length > 0 && <optgroup label="Without a mentor">{unpaired.map((s) => <option key={s.id} value={s.id}>{personName(s)}</option>)}</optgroup>}
                  <optgroup label="Everyone">{students.map((s) => <option key={s.id} value={s.id}>{personName(s)}</option>)}</optgroup>
                </select>
              </label>
              <label className="block">
                <span className="field-label">Mentor</span>
                <select name="mentor_id" required defaultValue="" className="field">
                  <option value="" disabled>Choose…</option>
                  {mentors.map((m) => <option key={m.id} value={m.id}>{personName(m)}</option>)}
                </select>
              </label>
              <Submit className="btn btn-dark">Assign mentor</Submit>
            </form>
          ) : <p className="text-[12.5px] text-muted">Add a mentor first.</p>}
        </Panel>
        <Panel title="Add a mentor">
          <AddStaffForm role="mentor" label="Make mentor" />
        </Panel>
      </div>
    </div>
  );
}
