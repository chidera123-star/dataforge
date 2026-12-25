import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink, FileText, GitBranch } from "lucide-react";
import { reviewProject } from "@/app/actions/admin";
import { ActionForm, ActionSubmit } from "@/components/app/forms";
import { Avatar, Empty, Page, PageHeader, Pill, Skeleton, StatePill } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { personName } from "@/lib/admin";
import { getProject, projectMustExplain } from "@/lib/content";
import { dateTime, one, type One } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Projects" };

const TABS = [
  { key: "submitted", label: "Awaiting review" },
  { key: "revision_requested", label: "Revision requested" },
  { key: "approved", label: "Approved" },
  { key: "draft", label: "Drafts" },
];
const FIELDS = ["problem", "data_used", "cleaning", "techniques", "findings", "recommendations"] as const;

export default function ProjectsAdminPage({ searchParams }: PageProps<"/admin/projects">) {
  return (
    <Page>
      <PageHeader eyebrow="Admin" title="Project review" desc="Review real-world projects. Approved projects become verified and appear in the student's public portfolio." />
      <Suspense fallback={<Skeleton h={640} />}>
        <Projects searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Projects({ searchParams }: { searchParams: PageProps<"/admin/projects">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const pick = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const id = /^[0-9a-f-]{36}$/.test(pick("id")) ? pick("id") : null;
  const status = TABS.some((t) => t.key === pick("status")) ? pick("status") : "submitted";

  const supabase = await createClient();
  let q = supabase
    .from("portfolio_projects")
    .select("id, project_key, title, summary, tools, github_url, dashboard_url, file_path, problem, data_used, cleaning, techniques, findings, recommendations, status, feedback, updated_at, student_id, student:profiles!portfolio_projects_student_id_fkey(full_name, email, avatar_url)")
    .order("updated_at", { ascending: status === "submitted" })
    .limit(50);
  q = id ? q.eq("id", id) : q.eq("status", status);
  const [{ data }, counts] = await Promise.all([q, supabase.from("portfolio_projects").select("status")]);
  const n = (s: string) => (counts.data ?? []).filter((r) => r.status === s).length;

  const paths = (data ?? []).map((p) => p.file_path).filter(Boolean) as string[];
  const links = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("submissions").createSignedUrls(paths, 3600);
    (signed ?? []).forEach((d) => d.path && d.signedUrl && links.set(d.path, d.signedUrl));
  }

  return (
    <>
      <nav className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/projects?status=${t.key}`} className={`rounded-full px-3 py-1.5 text-[12px] ${!id && status === t.key ? "bg-navy text-white" : "border border-line text-slate hover:border-navy"}`}>
            {t.label} · {n(t.key)}
          </Link>
        ))}
      </nav>
      {data?.length ? (
        <div className="space-y-5">
          {data.map((p) => {
            const s = one(p.student as One<{ full_name: string | null; email: string | null; avatar_url: string | null }>);
            const brief = p.project_key ? getProject(p.project_key) : null;
            return (
              <article key={p.id} className="rounded-2xl border border-line bg-white">
                <header className="flex flex-col justify-between gap-3 border-b border-line px-6 py-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <Avatar name={personName(s)} url={s?.avatar_url} />
                    <div>
                      <p className="text-[14px] font-semibold text-navy">{p.title}</p>
                      <p className="text-[11.5px] text-muted">
                        <Link href={`/admin/students/${p.student_id}`} className="hover:underline">{personName(s)}</Link>
                        {brief && ` · ${brief.title}`} · updated {dateTime(p.updated_at)}
                      </p>
                    </div>
                  </div>
                  <StatePill status={p.status} />
                </header>
                <div className="grid gap-6 p-6 lg:grid-cols-[1.6fr_1fr]">
                  <div className="space-y-4">
                    {p.summary && <p className="text-[13px] text-ink">{p.summary}</p>}
                    {FIELDS.map((f, i) => (
                      <div key={f}>
                        <p className="eyebrow !text-[10px]">{i + 1}. {projectMustExplain[i]}</p>
                        <p className={`mt-1 whitespace-pre-line text-[12.5px] leading-relaxed ${p[f] ? "text-ink" : "italic text-muted"}`}>{p[f] || "Not written yet"}</p>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-1.5">{(p.tools ?? []).map((t: string) => <Pill key={t} dot={false}>{t}</Pill>)}</div>
                    <div className="space-y-1.5 text-[12.5px]">
                      {p.github_url && <a href={p.github_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-teal-dark hover:underline"><GitBranch className="h-3.5 w-3.5" /> Repository</a>}
                      {p.dashboard_url && <a href={p.dashboard_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-teal-dark hover:underline"><ExternalLink className="h-3.5 w-3.5" /> Live dashboard</a>}
                      {p.file_path && links.get(p.file_path) && <a href={links.get(p.file_path)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-teal-dark hover:underline"><FileText className="h-3.5 w-3.5" /> Project file</a>}
                    </div>
                    {p.status !== "draft" && (
                      <ActionForm action={reviewProject} className="space-y-3 rounded-xl bg-mist p-4">
                        <input type="hidden" name="id" value={p.id} />
                        <label className="block"><span className="field-label">Feedback for the student</span><textarea name="feedback" rows={5} defaultValue={p.feedback ?? ""} className="field" /></label>
                        <div className="flex flex-wrap gap-2">
                          <ActionSubmit className="btn btn-dark !h-9" name="status" value="approved">Approve and verify</ActionSubmit>
                          <ActionSubmit className="btn btn-outline !h-9" name="status" value="revision_requested">Request revision</ActionSubmit>
                        </div>
                      </ActionForm>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty>{status === "submitted" ? "Nothing waiting for review. Nice." : "No projects here."}</Empty>
      )}
    </>
  );
}
