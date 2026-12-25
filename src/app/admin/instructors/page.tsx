import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { setRole } from "@/app/actions/admin";
import { AddStaffForm } from "@/components/app/AddStaffForm";
import { Submit } from "@/components/app/forms";
import { Avatar, Empty, Page, PageHeader, Panel, Skeleton } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getCohorts, getPeople, personName } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Instructors" };

export default function InstructorsPage() {
  return (
    <Page>
      <PageHeader eyebrow="Admin" title="Instructors" desc="Instructors teach, grade and review work for the cohorts they're assigned to. Assign them from each cohort's page." />
      <Suspense fallback={<Skeleton h={480} />}>
        <Instructors />
      </Suspense>
    </Page>
  );
}

async function Instructors() {
  await requireAdmin();
  const supabase = await createClient();
  const [instructors, cohorts, { data: links }, { data: classes }] = await Promise.all([
    getPeople("instructor"),
    getCohorts(),
    supabase.from("cohort_instructors").select("cohort_id, instructor_id"),
    supabase.from("live_classes").select("instructor_id").gte("starts_at", new Date().toISOString()),
  ]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <Panel title={`${instructors.length} instructor${instructors.length === 1 ? "" : "s"}`}>
        {instructors.length ? (
          <ul className="divide-y divide-line">
            {instructors.map((i) => {
              const mine = (links ?? []).filter((l) => l.instructor_id === i.id).map((l) => cohorts.find((c) => c.id === l.cohort_id)).filter(Boolean);
              const upcoming = (classes ?? []).filter((c) => c.instructor_id === i.id).length;
              return (
                <li key={i.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <Avatar name={personName(i)} url={i.avatar_url} />
                    <div>
                      <Link href={`/admin/students/${i.id}`} className="text-[13px] font-medium text-navy hover:underline">{personName(i)}</Link>
                      <p className="text-[11.5px] text-muted">{i.email} · {upcoming} upcoming class{upcoming === 1 ? "" : "es"}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {mine.length ? mine.map((c) => (
                          <Link key={c!.id} href={`/admin/cohorts/${c!.id}`} className="rounded-md border border-line px-2 py-0.5 text-[11px] text-slate hover:border-navy">{c!.label}</Link>
                        )) : <span className="text-[11.5px] text-muted">No cohorts assigned</span>}
                      </div>
                    </div>
                  </div>
                  <form action={setRole}>
                    <input type="hidden" name="id" value={i.id} />
                    <input type="hidden" name="role" value="student" />
                    <Submit confirm={`Remove instructor access from ${personName(i)}?`}>Remove role</Submit>
                  </form>
                </li>
              );
            })}
          </ul>
        ) : <Empty>No instructors yet.</Empty>}
      </Panel>
      <Panel title="Add an instructor" className="lg:self-start">
        <AddStaffForm role="instructor" label="Make instructor" />
      </Panel>
    </div>
  );
}
