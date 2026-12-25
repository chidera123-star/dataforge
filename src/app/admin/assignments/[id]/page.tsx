import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FileText, GitBranch } from "lucide-react";
import { deleteAssignment, gradeSubmission } from "@/app/actions/admin";
import { AssignmentForm } from "@/components/app/AssignmentForm";
import { ActionForm, ActionSubmit, Submit } from "@/components/app/forms";
import { Avatar, Empty, Page, PageHeader, Panel, Pill, Skeleton, StatePill } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getCohorts, personName } from "@/lib/admin";
import { dateTime, one, type One } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Assignment" };

export default function AssignmentAdminPage({ params }: PageProps<"/admin/assignments/[id]">) {
  return (
    <Page>
      <Suspense fallback={<Skeleton h={720} />}>
        <Assignment params={params} />
      </Suspense>
    </Page>
  );
}

async function Assignment({ params }: { params: PageProps<"/admin/assignments/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: a }, cohorts] = await Promise.all([
    supabase.from("assignments").select("id, cohort_id, title, instructions, dataset_url, due_at").eq("id", id).maybeSingle(),
    getCohorts(),
  ]);
  if (!a) notFound();

  const [{ data: subs }, { data: enr }] = await Promise.all([
    supabase
      .from("submissions")
      .select("id, student_id, file_path, github_url, notes, status, grade, feedback, submitted_at, student:profiles(full_name, email, avatar_url)")
      .eq("assignment_id", id)
      .order("submitted_at"),
    supabase.from("enrolments").select("student_id, student:profiles(full_name, email)").eq("cohort_id", a.cohort_id),
  ]);
  type P = { full_name: string | null; email: string | null; avatar_url?: string | null };
  const links = new Map<string, string>();
  const paths = (subs ?? []).map((s) => s.file_path).filter(Boolean) as string[];
  if (paths.length) {
    const { data } = await supabase.storage.from("submissions").createSignedUrls(paths, 3600);
    (data ?? []).forEach((d) => d.path && d.signedUrl && links.set(d.path, d.signedUrl));
  }
  const submitted = new Set((subs ?? []).map((s) => s.student_id));
  const missing = (enr ?? []).filter((e) => !submitted.has(e.student_id));
  const order = { submitted: 0, revision_requested: 1, graded: 2, approved: 3 } as Record<string, number>;
  const sorted = [...(subs ?? [])].sort((x, y) => (order[x.status] ?? 9) - (order[y.status] ?? 9));

  return (
    <>
      <PageHeader
        eyebrow="Assignment"
        back={{ href: "/admin/assignments", label: "Assignments" }}
        title={a.title}
        desc={`${cohorts.find((c) => c.id === a.cohort_id)?.label ?? ""}${a.due_at ? ` · due ${dateTime(a.due_at)}` : ""}`}
      />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <h2 className="text-[13px] font-semibold text-navy">Submissions · {subs?.length ?? 0} of {enr?.length ?? 0}</h2>
          {sorted.length ? sorted.map((s) => {
            const st = one(s.student as One<P>);
            return (
              <section key={s.id} className={`rounded-2xl border bg-white p-5 ${s.status === "submitted" ? "border-orange/40" : "border-line"}`}>
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/admin/students/${s.student_id}`} className="flex items-center gap-3">
                    <Avatar name={personName(st)} url={st?.avatar_url} size={32} />
                    <span><span className="block text-[13px] font-medium text-navy hover:underline">{personName(st)}</span><span className="block text-[11.5px] text-muted">{dateTime(s.submitted_at)}{a.due_at && s.submitted_at > a.due_at ? " · late" : ""}</span></span>
                  </Link>
                  <span className="flex items-center gap-2">{s.grade != null && <span className="font-medium text-navy">{Number(s.grade)}%</span>}<StatePill status={s.status} /></span>
                </div>
                <div className="mt-3 flex flex-wrap gap-3 text-[12.5px]">
                  {s.file_path && links.get(s.file_path) && <a href={links.get(s.file_path)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-teal-dark hover:underline"><FileText className="h-3.5 w-3.5" /> {s.file_path.split("/").pop()?.replace(/^\d+-/, "")}</a>}
                  {s.github_url && <a href={s.github_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-teal-dark hover:underline"><GitBranch className="h-3.5 w-3.5" /> GitHub</a>}
                </div>
                {s.notes && <p className="mt-2 text-[12.5px] text-slate">&ldquo;{s.notes}&rdquo;</p>}
                <details className="mt-3" open={s.status === "submitted"}>
                  <summary className="cursor-pointer text-[12px] font-medium text-orange-600">{s.status === "submitted" ? "Grade" : "Edit feedback"}</summary>
                  <ActionForm action={gradeSubmission} className="mt-3 space-y-3">
                    <input type="hidden" name="id" value={s.id} />
                    <div className="grid grid-cols-[110px_1fr] gap-3">
                      <label className="block"><span className="field-label">Grade (%)</span><input name="grade" type="number" min={0} max={100} step="0.5" defaultValue={s.grade ?? ""} className="field" /></label>
                      <label className="block"><span className="field-label">Feedback</span><textarea name="feedback" rows={3} defaultValue={s.feedback ?? ""} className="field" /></label>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <ActionSubmit className="btn btn-dark !h-8 !text-[12px]" name="status" value="graded">Save grade</ActionSubmit>
                      <ActionSubmit className="btn btn-outline !h-8 !text-[12px]" name="status" value="approved">Approve</ActionSubmit>
                      <ActionSubmit className="btn btn-ghost !h-8 !text-[12px] !text-orange-600" name="status" value="revision_requested">Request revision</ActionSubmit>
                    </div>
                  </ActionForm>
                </details>
              </section>
            );
          }) : <Empty>No submissions yet.</Empty>}
          {missing.length > 0 && (
            <Panel title={`Not submitted · ${missing.length}`}>
              <div className="flex flex-wrap gap-1.5">
                {missing.map((e) => <Pill key={e.student_id} tone="neutral" dot={false}>{personName(one(e.student as One<P>))}</Pill>)}
              </div>
            </Panel>
          )}
        </div>
        <div className="space-y-4 lg:self-start">
          <Panel title="Assignment details">
            <AssignmentForm a={a} cohorts={cohorts} />
          </Panel>
          <form action={deleteAssignment}>
            <input type="hidden" name="id" value={a.id} />
            <Submit className="text-[12px] text-error hover:underline" confirm="Delete this assignment and all its submissions?">Delete assignment</Submit>
          </form>
        </div>
      </div>
    </>
  );
}
