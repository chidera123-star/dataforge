import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Award, BadgeCheck, ExternalLink, GitBranch, Link2 } from "lucide-react";
import { updatePortfolio } from "@/app/actions/student";
import { ActionForm, ActionSubmit, UploadField } from "@/components/app/forms";
import { Avatar, Empty, Notice, Page, PageHeader, Panel, Pill, Skeleton } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { dateShort } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My Portfolio" };

export default function PortfolioPage() {
  return (
    <Page>
      <PageHeader eyebrow="My Portfolio" title="My portfolio" desc="Your professional profile, verified projects and certificates, in one shareable link for employers." />
      <Suspense fallback={<Skeleton h={640} />}>
        <Portfolio />
      </Suspense>
    </Page>
  );
}

async function Portfolio() {
  const viewer = await getViewer();
  const supabase = await createClient();
  const [{ data: p }, { data: projects }, { data: certs }] = await Promise.all([
    supabase.from("profiles").select("full_name, username, headline, bio, avatar_url, skills, github_url, linkedin_url, cv_url, discoverable, portfolio_approved").eq("id", viewer.id).single(),
    supabase.from("portfolio_projects").select("id, title, summary, tools, github_url, dashboard_url, verified").eq("student_id", viewer.id).eq("verified", true),
    supabase.from("certificates").select("code, programme_title, issued_on").eq("student_id", viewer.id).eq("revoked", false),
  ]);
  if (!p) return null;
  const publicPath = p.username ? `/portfolio/${p.username}` : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="space-y-6">
        <Panel title="Public link">
          {publicPath && p.portfolio_approved ? (
            <div className="space-y-3">
              <Pill tone="success">Live</Pill>
              <Link href={publicPath} target="_blank" className="flex items-center gap-2 break-all font-mono text-[12.5px] text-teal-dark hover:underline">
                dataforge.com{publicPath} <ExternalLink className="h-3 w-3 shrink-0" />
              </Link>
            </div>
          ) : (
            <Notice>
              {!p.username
                ? "Choose a username below to get your shareable link."
                : `Your link will be dataforge.com/portfolio/${p.username}. It goes live once DataForge approves your portfolio.`}
            </Notice>
          )}
        </Panel>

        <Panel title="Edit profile">
          <ActionForm action={updatePortfolio}>
            <UploadField name="avatar_url" bucket="avatars" folder={viewer.id} label="Profile picture" accept="image/*" defaultValue={p.avatar_url ?? ""} maxMb={5} />
            <label className="block"><span className="field-label">Portfolio username</span><input name="username" defaultValue={p.username ?? ""} placeholder="ada-okafor" className="field" /></label>
            <label className="block"><span className="field-label">Professional headline</span><input name="headline" defaultValue={p.headline ?? ""} placeholder="Junior data analyst · Excel, SQL, Power BI" className="field" /></label>
            <label className="block"><span className="field-label">Professional introduction</span><textarea name="bio" rows={4} defaultValue={p.bio ?? ""} className="field" /></label>
            <label className="block"><span className="field-label">Technical skills (comma separated)</span><input name="skills" defaultValue={(p.skills ?? []).join(", ")} placeholder="Excel, SQL, Power BI, Python" className="field" /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="field-label">GitHub profile</span><input name="github_url" type="url" defaultValue={p.github_url ?? ""} placeholder="https://github.com/…" className="field" /></label>
              <label className="block"><span className="field-label">LinkedIn profile</span><input name="linkedin_url" type="url" defaultValue={p.linkedin_url ?? ""} placeholder="https://linkedin.com/in/…" className="field" /></label>
            </div>
            <UploadField name="cv_url" bucket="avatars" folder={viewer.id} label="CV (PDF)" accept="application/pdf" defaultValue={p.cv_url ?? ""} maxMb={5} hint="Your mentor or the career team reviews it for your readiness score." />
            <label className="flex items-start gap-3 rounded-xl border border-line p-4">
              <input type="checkbox" name="discoverable" defaultChecked={p.discoverable} className="mt-0.5 h-4 w-4 accent-[#0E9AA7]" />
              <span>
                <span className="block text-[13px] font-medium text-navy">Let employers discover me</span>
                <span className="block text-[12px] text-slate">Employers can find your portfolio and contact you about opportunities.</span>
              </span>
            </label>
            <ActionSubmit>Save portfolio</ActionSubmit>
          </ActionForm>
        </Panel>
      </div>

      <div className="space-y-6">
        <section className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="bg-navy px-7 pb-7 pt-8 text-white">
            <p className="eyebrow !text-white/50">Preview</p>
            <div className="mt-4 flex items-center gap-4">
              <Avatar name={p.full_name} url={p.avatar_url} size={56} />
              <div>
                <p className="font-display text-[22px] font-semibold tracking-[-0.03em]">{p.full_name}</p>
                <p className="text-[12.5px] text-white/70">{p.headline || "Add a professional headline"}</p>
              </div>
            </div>
            {p.bio && <p className="mt-5 text-[13px] leading-relaxed text-white/80">{p.bio}</p>}
            <div className="mt-5 flex flex-wrap gap-1.5">
              {(p.skills ?? []).map((s: string) => <span key={s} className="rounded-md bg-white/10 px-2 py-1 text-[11px]">{s}</span>)}
            </div>
            <div className="mt-5 flex gap-3 text-[12px] text-white/70">
              {p.github_url && <a href={p.github_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-white"><GitBranch className="h-3.5 w-3.5" /> GitHub</a>}
              {p.linkedin_url && <a href={p.linkedin_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-white"><Link2 className="h-3.5 w-3.5" /> LinkedIn</a>}
            </div>
          </div>
          <div className="p-6">
            <h3 className="text-[13px] font-semibold text-navy">Verified projects</h3>
            {projects?.length ? (
              <ul className="mt-3 space-y-3">
                {projects.map((pr) => (
                  <li key={pr.id} className="rounded-xl border border-line p-4">
                    <p className="flex items-center gap-2 text-[13px] font-medium text-navy"><BadgeCheck className="h-3.5 w-3.5 text-success" /> {pr.title}</p>
                    {pr.summary && <p className="mt-1 text-[12px] text-slate">{pr.summary}</p>}
                    <p className="mt-2 text-[11px] text-muted">{(pr.tools ?? []).join(" · ")}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-3"><Empty action={<Link href="/dashboard/projects" className="btn btn-outline">Go to projects</Link>}>Only instructor-approved projects appear here.</Empty></div>
            )}
            <h3 className="mt-6 text-[13px] font-semibold text-navy">Certificates</h3>
            {certs?.length ? (
              <ul className="mt-3 space-y-2">
                {certs.map((c) => (
                  <li key={c.code} className="flex items-center gap-2 text-[12.5px] text-ink"><Award className="h-3.5 w-3.5 text-orange-600" /> {c.programme_title} <span className="text-muted">· {dateShort(c.issued_on)}</span></li>
                ))}
              </ul>
            ) : <p className="mt-2 text-[12.5px] text-muted">Certificates appear here once issued.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
