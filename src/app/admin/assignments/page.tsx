import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AssignmentForm } from "@/components/app/AssignmentForm";
import { Page, PageHeader, Panel, Pill, Skeleton, Table, TableEmpty, Td } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getCohorts } from "@/lib/admin";
import { dateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Assignments" };

export default function AssignmentsAdminPage({ searchParams }: PageProps<"/admin/assignments">) {
  return (
    <Page>
      <PageHeader eyebrow="Admin" title="Assignments" desc="Create practical tasks for a cohort, then grade submissions, give feedback and request revisions." />
      <Suspense fallback={<Skeleton h={640} />}>
        <Assignments searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Assignments({ searchParams }: { searchParams: PageProps<"/admin/assignments">["searchParams"] }) {
  await requireAdmin();
  const raw = (await searchParams).cohort;
  const cohorts = await getCohorts();
  const cohort = cohorts.find((c) => c.id === raw)?.id;
  const supabase = await createClient();
  let q = supabase
    .from("assignments")
    .select("id, title, due_at, cohort_id, submissions(status)")
    .order("due_at", { ascending: false, nullsFirst: true })
    .limit(200);
  if (cohort) q = q.eq("cohort_id", cohort);
  const [{ data }, { data: enr }] = await Promise.all([q, supabase.from("enrolments").select("cohort_id")]);
  const sizes = new Map<string, number>();
  (enr ?? []).forEach((e) => sizes.set(e.cohort_id, (sizes.get(e.cohort_id) ?? 0) + 1));

  return (
    <>
      <nav className="flex flex-wrap gap-1.5">
        <Link href="/admin/assignments" className={`rounded-full px-3 py-1.5 text-[12px] ${!cohort ? "bg-navy text-white" : "border border-line text-slate hover:border-navy"}`}>All cohorts</Link>
        {cohorts.map((c) => (
          <Link key={c.id} href={`/admin/assignments?cohort=${c.id}`} className={`rounded-full px-3 py-1.5 text-[12px] ${cohort === c.id ? "bg-navy text-white" : "border border-line text-slate hover:border-navy"}`}>{c.label}</Link>
        ))}
      </nav>
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Table head={["Assignment", "Due", "Submitted", "To grade"]} minWidth={560} empty={!data?.length && <TableEmpty>No assignments yet.</TableEmpty>}>
          {(data ?? []).map((a) => {
            const subs = (a.submissions ?? []) as { status: string }[];
            const toGrade = subs.filter((s) => s.status === "submitted").length;
            return (
              <tr key={a.id} className="hover:bg-mist/50">
                <Td>
                  <Link href={`/admin/assignments/${a.id}`} className="font-medium text-navy hover:underline">{a.title}</Link>
                  <span className="block text-[11.5px] text-muted">{cohorts.find((c) => c.id === a.cohort_id)?.label}</span>
                </Td>
                <Td className="text-slate">{a.due_at ? dateTime(a.due_at) : "—"}</Td>
                <Td className="text-slate">{subs.length}/{sizes.get(a.cohort_id) ?? 0}</Td>
                <Td>{toGrade ? <Pill tone="orange">{toGrade} waiting</Pill> : <span className="text-muted">—</span>}</Td>
              </tr>
            );
          })}
        </Table>
        <Panel title="New assignment" className="lg:self-start">
          {cohorts.length ? <AssignmentForm a={{ cohort_id: cohort }} cohorts={cohorts} /> : <p className="text-[12.5px] text-muted">Create a cohort first.</p>}
        </Panel>
      </div>
    </>
  );
}
