import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Database, FileText, GitBranch } from "lucide-react";
import { submitAssignment } from "@/app/actions/student";
import { ActionForm, ActionSubmit, UploadField } from "@/components/app/forms";
import { Notice, Page, PageHeader, Panel, Skeleton, StatePill } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Assignment" };

export default function AssignmentPage({ params }: PageProps<"/dashboard/assignments/[id]">) {
  return (
    <Page narrow>
      <Suspense fallback={<Skeleton h={560} />}>
        <Assignment params={params} />
      </Suspense>
    </Page>
  );
}

async function Assignment({ params }: { params: PageProps<"/dashboard/assignments/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const viewer = await getViewer();
  const supabase = await createClient();
  const [{ data: a }, { data: sub }] = await Promise.all([
    supabase.from("assignments").select("id, title, instructions, dataset_url, due_at").eq("id", id).maybeSingle(),
    supabase.from("submissions").select("file_path, github_url, notes, status, grade, feedback, submitted_at, reviewed_at").eq("assignment_id", id).eq("student_id", viewer.id).maybeSingle(),
  ]);
  if (!a) notFound();

  let fileLink: string | null = null;
  if (sub?.file_path) {
    const { data } = await supabase.storage.from("submissions").createSignedUrl(sub.file_path, 600);
    fileLink = data?.signedUrl ?? null;
  }
  const locked = sub && (sub.status === "approved" || sub.status === "graded");
  const overdue = a.due_at && a.due_at < new Date().toISOString();

  return (
    <>
      <PageHeader
        eyebrow="Assignment"
        back={{ href: "/dashboard/assignments", label: "Assignments" }}
        title={a.title}
        desc={a.due_at ? `Due ${dateTime(a.due_at)}${overdue ? " (deadline passed)" : ""}` : "No deadline"}
        action={sub && <StatePill status={sub.status} />}
      />

      <Panel title="Instructions">
        <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-ink">{a.instructions || "Your instructor hasn't added instructions yet."}</p>
        {a.dataset_url && (
          <a href={a.dataset_url} target="_blank" rel="noreferrer" className="btn btn-outline mt-5"><Database className="h-3.5 w-3.5" /> Download dataset</a>
        )}
      </Panel>

      {sub && (sub.feedback || sub.grade != null) && (
        <Panel title="Instructor feedback" action={sub.grade != null && <span className="font-display text-[22px] font-semibold tracking-[-0.03em] text-teal-dark">{Number(sub.grade)}%</span>}>
          <p className="whitespace-pre-line text-[13px] leading-relaxed text-ink">{sub.feedback || "Graded without written comments."}</p>
          {sub.reviewed_at && <p className="mt-3 text-[11.5px] text-muted">Reviewed {dateTime(sub.reviewed_at)}</p>}
        </Panel>
      )}

      {sub && (
        <Panel title="Your submission">
          <div className="space-y-2 text-[13px]">
            <p className="text-[12px] text-muted">Submitted {dateTime(sub.submitted_at)}</p>
            {fileLink && <a href={fileLink} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-teal-dark hover:underline"><FileText className="h-3.5 w-3.5" /> {sub.file_path!.split("/").pop()?.replace(/^\d+-/, "")}</a>}
            {sub.github_url && <a href={sub.github_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-teal-dark hover:underline"><GitBranch className="h-3.5 w-3.5" /> {sub.github_url}</a>}
            {sub.notes && <p className="text-slate">{sub.notes}</p>}
          </div>
        </Panel>
      )}

      {locked ? (
        <Notice>This assignment has been marked. Well done. If you need to change something, ask your instructor to reopen it.</Notice>
      ) : (
        <Panel title={sub ? (sub.status === "revision_requested" ? "Submit your corrections" : "Update your submission") : "Submit your work"}>
          <ActionForm action={submitAssignment}>
            <input type="hidden" name="assignment_id" value={a.id} />
            <UploadField name="file_path" bucket="submissions" folder={`${viewer.id}/${a.id}`} returns="path" label="Your file" defaultValue={sub?.file_path ?? ""} accept=".xlsx,.xls,.csv,.pbix,.ipynb,.py,.sql,.pdf,.docx,.zip,.png,.jpg" hint="Excel, CSV, Power BI, notebook, SQL, PDF or ZIP · up to 25 MB" />
            <label className="block">
              <span className="field-label">GitHub link (if applicable)</span>
              <input name="github_url" type="url" defaultValue={sub?.github_url ?? ""} placeholder="https://github.com/you/repo" className="field" />
            </label>
            <label className="block">
              <span className="field-label">Notes for your instructor</span>
              <textarea name="notes" rows={3} defaultValue={sub?.notes ?? ""} className="field" />
            </label>
            <ActionSubmit>{sub ? "Resubmit" : "Submit assignment"}</ActionSubmit>
          </ActionForm>
        </Panel>
      )}
    </>
  );
}
