import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BadgeCheck } from "lucide-react";
import { saveProject } from "@/app/actions/student";
import { ActionForm, ActionSubmit, UploadField } from "@/components/app/forms";
import { Notice, Page, PageHeader, Panel, Pill, Skeleton, StatePill } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { getProject, projects } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Project" };

export function generateStaticParams() {
  return projects.map((p) => ({ key: p.key }));
}

const sections = [
  { name: "problem", label: "1. The problem", hint: "What business question were you answering, and for whom?" },
  { name: "data_used", label: "2. The data used", hint: "Where the data came from, its size and the key fields." },
  { name: "cleaning", label: "3. How the data was cleaned", hint: "Missing values, duplicates, types, outliers: what you changed and why." },
  { name: "techniques", label: "4. Techniques applied", hint: "Formulas, queries, measures, models or charts you used." },
  { name: "findings", label: "5. What was discovered", hint: "The three to five most important insights, with numbers." },
  { name: "recommendations", label: "6. Recommendations", hint: "What the business should do next, based on your findings." },
] as const;

export default async function ProjectPage({ params }: PageProps<"/dashboard/projects/[key]">) {
  const { key } = await params;
  const p = getProject(key);
  if (!p) notFound();
  return (
    <Page narrow>
      <PageHeader eyebrow="Project" back={{ href: "/dashboard/projects", label: "Projects" }} title={p.title} desc={p.focus} />
      <Suspense fallback={<Skeleton h={720} />}>
        <ProjectForm projectKey={p.key} defaultTitle={p.title} tool={p.tool} />
      </Suspense>
    </Page>
  );
}

async function ProjectForm({ projectKey, defaultTitle, tool }: { projectKey: string; defaultTitle: string; tool: string }) {
  const viewer = await getViewer();
  const supabase = await createClient();
  const { data: row } = await supabase
    .from("portfolio_projects")
    .select("title, summary, tools, github_url, dashboard_url, file_path, problem, data_used, cleaning, techniques, findings, recommendations, status, verified, feedback")
    .eq("student_id", viewer.id)
    .eq("project_key", projectKey)
    .maybeSingle();

  return (
    <>
      {row && (
        <div className="flex flex-wrap items-center gap-3">
          {row.verified ? <Pill tone="success"><BadgeCheck className="h-3 w-3" /> Verified: appears in your portfolio</Pill> : <StatePill status={row.status} />}
        </div>
      )}
      {row?.feedback && (
        <Panel title="Instructor feedback" className={row.status === "revision_requested" ? "!border-orange/40" : ""}>
          <p className="whitespace-pre-line text-[13px] leading-relaxed text-ink">{row.feedback}</p>
        </Panel>
      )}
      {row?.status === "submitted" && <Notice>Submitted for review. You can still make changes; your instructor will see the latest version.</Notice>}
      {row?.verified && <Notice tone="orange">Editing a verified project sends it back for review, and it leaves your verified portfolio until it&apos;s approved again.</Notice>}

      <ActionForm action={saveProject} className="space-y-6">
        <input type="hidden" name="project_key" value={projectKey} />
        <Panel title="Overview">
          <div className="space-y-4">
            <label className="block"><span className="field-label">Title</span><input name="title" required defaultValue={row?.title ?? defaultTitle} className="field" /></label>
            <label className="block"><span className="field-label">One-line summary</span><input name="summary" defaultValue={row?.summary ?? ""} placeholder="What you built and the headline result" className="field" /></label>
            <label className="block"><span className="field-label">Tools used (comma separated)</span><input name="tools" defaultValue={row?.tools?.join(", ") ?? tool} className="field" /></label>
          </div>
        </Panel>
        <Panel title="The write-up">
          <div className="space-y-5">
            {sections.map((s) => (
              <label key={s.name} className="block">
                <span className="field-label">{s.label}</span>
                <textarea name={s.name} rows={4} defaultValue={row?.[s.name] ?? ""} placeholder={s.hint} className="field" />
              </label>
            ))}
          </div>
        </Panel>
        <Panel title="Evidence">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="field-label">GitHub repository</span><input name="github_url" type="url" defaultValue={row?.github_url ?? ""} placeholder="https://github.com/…" className="field" /></label>
            <label className="block"><span className="field-label">Live dashboard or report link</span><input name="dashboard_url" type="url" defaultValue={row?.dashboard_url ?? ""} placeholder="https://app.powerbi.com/…" className="field" /></label>
          </div>
          <div className="mt-4">
            <UploadField name="file_path" bucket="submissions" folder={`${viewer.id}/projects`} returns="path" label="Project file (optional)" defaultValue={row?.file_path ?? ""} hint="Workbook, .pbix, notebook, PDF or ZIP · up to 25 MB" />
          </div>
        </Panel>
        <div className="sticky bottom-4 flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-line bg-white/95 p-4 backdrop-blur">
          <ActionSubmit className="btn btn-outline" name="intent" value="draft">Save draft</ActionSubmit>
          <ActionSubmit name="intent" value="submit">Submit for review</ActionSubmit>
        </div>
      </ActionForm>
    </>
  );
}

