import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteClass, saveClass } from "@/app/actions/admin";
import { ActionForm, ActionSubmit, Submit, UploadField } from "@/components/app/forms";
import { Empty, Page, PageHeader, Panel, Pill, Skeleton } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getCohorts, getPeople, personName, type CohortOption, type Person } from "@/lib/admin";
import { dateTime, toLocalInput } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Live Classes" };

export default function LiveClassesAdminPage({ searchParams }: PageProps<"/admin/live-classes">) {
  return (
    <Page>
      <PageHeader eyebrow="Admin" title="Live classes" desc="Publish each cohort's timetable. Students are notified when a class is scheduled, and joining records attendance." />
      <Suspense fallback={<Skeleton h={640} />}>
        <Classes searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

type Cls = {
  id?: string; cohort_id?: string; title?: string; starts_at?: string; duration_min?: number; meeting_url?: string | null;
  recording_url?: string | null; resources_url?: string | null; instructor_id?: string | null; notes?: string | null;
};

function ClassForm({ c = {}, cohorts, instructors, platform }: { c?: Cls; cohorts: CohortOption[]; instructors: Person[]; platform: string }) {
  return (
    <ActionForm action={saveClass} resetOnSuccess={!c.id}>
      {c.id && <input type="hidden" name="id" value={c.id} />}
      <label className="block"><span className="field-label">Title</span><input name="title" required defaultValue={c.title ?? ""} placeholder="SQL joins live workshop" className="field" /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">Cohort</span>
          <select name="cohort_id" required defaultValue={c.cohort_id ?? ""} className="field">
            <option value="" disabled>Choose…</option>
            {cohorts.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="field-label">Instructor</span>
          <select name="instructor_id" defaultValue={c.instructor_id ?? ""} className="field">
            <option value="">Not set</option>
            {instructors.map((i) => <option key={i.id} value={i.id}>{personName(i)}</option>)}
          </select>
        </label>
        <label className="block"><span className="field-label">Starts (WAT)</span><input name="starts_at" type="datetime-local" required defaultValue={toLocalInput(c.starts_at)} className="field" /></label>
        <label className="block"><span className="field-label">Duration (minutes)</span><input name="duration_min" type="number" min={5} defaultValue={c.duration_min ?? 60} className="field" /></label>
      </div>
      <label className="block"><span className="field-label">{platform} link</span><input name="meeting_url" type="url" defaultValue={c.meeting_url ?? ""} placeholder="https://meet.google.com/…" className="field" /></label>
      <label className="block"><span className="field-label">Notes for students</span><input name="notes" defaultValue={c.notes ?? ""} placeholder="Bring the sales dataset from lesson 3" className="field" /></label>
      {c.id && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="field-label">Recording link</span><input name="recording_url" type="url" defaultValue={c.recording_url ?? ""} className="field" /></label>
          <UploadField name="resources_url" bucket="materials" folder="classes" label="Slides or notes" defaultValue={c.resources_url ?? ""} maxMb={50} />
        </div>
      )}
      <ActionSubmit className="btn btn-dark">{c.id ? "Save class" : "Schedule class"}</ActionSubmit>
    </ActionForm>
  );
}

async function Classes({ searchParams }: { searchParams: PageProps<"/admin/live-classes">["searchParams"] }) {
  await requireAdmin();
  const raw = (await searchParams).cohort;
  const [cohorts, instructors, settings] = await Promise.all([getCohorts(), getPeople("instructor"), getSettings()]);
  const cohort = cohorts.find((c) => c.id === raw)?.id;
  const supabase = await createClient();
  let q = supabase
    .from("live_classes")
    .select("id, cohort_id, title, starts_at, duration_min, meeting_url, recording_url, resources_url, instructor_id, notes, attendance(count)")
    .order("starts_at", { ascending: false })
    .limit(200);
  if (cohort) q = q.eq("cohort_id", cohort);
  const { data } = await q;
  const now = new Date().toISOString();
  const upcoming = (data ?? []).filter((c) => c.starts_at >= now).reverse();
  const past = (data ?? []).filter((c) => c.starts_at < now);

  const row = (c: NonNullable<typeof data>[number]) => (
    <li key={c.id} className="py-3.5">
      <details className="group">
        <summary className="flex cursor-pointer list-none flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <span>
            <span className="block text-[13px] font-medium text-navy">{c.title}</span>
            <span className="block text-[11.5px] text-muted">
              {dateTime(c.starts_at)} · {c.duration_min} min · {cohorts.find((x) => x.id === c.cohort_id)?.label}
              {c.instructor_id ? ` · ${personName(instructors.find((i) => i.id === c.instructor_id))}` : ""}
            </span>
          </span>
          <span className="flex items-center gap-2">
            {c.starts_at < now && <Pill tone="neutral">{(c.attendance as { count: number }[])?.[0]?.count ?? 0} attended</Pill>}
            {!c.meeting_url && c.starts_at >= now && <Pill tone="orange">No link</Pill>}
            {c.starts_at < now && !c.recording_url && <Pill tone="warning">No recording</Pill>}
            <span className="text-[11.5px] text-orange-600 group-open:hidden">Edit</span>
          </span>
        </summary>
        <div className="mt-4 rounded-xl bg-mist p-4">
          <ClassForm c={c} cohorts={cohorts} instructors={instructors} platform={settings.meeting_platform} />
          <form action={deleteClass} className="mt-3">
            <input type="hidden" name="id" value={c.id} />
            <Submit className="text-[11.5px] text-error hover:underline" confirm="Delete this class?">Delete class</Submit>
          </form>
        </div>
      </details>
    </li>
  );

  return (
    <>
      <nav className="flex flex-wrap gap-1.5">
        <Link href="/admin/live-classes" className={`rounded-full px-3 py-1.5 text-[12px] ${!cohort ? "bg-navy text-white" : "border border-line text-slate hover:border-navy"}`}>All cohorts</Link>
        {cohorts.map((c) => (
          <Link key={c.id} href={`/admin/live-classes?cohort=${c.id}`} className={`rounded-full px-3 py-1.5 text-[12px] ${cohort === c.id ? "bg-navy text-white" : "border border-line text-slate hover:border-navy"}`}>{c.label}</Link>
        ))}
      </nav>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Panel title={`Upcoming · ${upcoming.length}`}>
            {upcoming.length ? <ul className="divide-y divide-line">{upcoming.map(row)}</ul> : <Empty>No upcoming classes.</Empty>}
          </Panel>
          <Panel title="Past classes">
            {past.length ? <ul className="divide-y divide-line">{past.map(row)}</ul> : <Empty>No classes held yet.</Empty>}
          </Panel>
        </div>
        <Panel title="Schedule a class" className="lg:sticky lg:top-24 lg:self-start">
          {cohorts.length ? <ClassForm c={{ cohort_id: cohort }} cohorts={cohorts} instructors={instructors} platform={settings.meeting_platform} /> : <Empty>Create a cohort first.</Empty>}
        </Panel>
      </div>
    </>
  );
}
