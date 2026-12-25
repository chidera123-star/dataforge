import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Award, BadgeCheck, ExternalLink, GitBranch, Link2 } from "lucide-react";
import { createPublicClient } from "@/lib/supabase/server";

type Portfolio = {
  full_name: string | null; username: string; headline: string | null; bio: string | null; avatar_url: string | null;
  skills: string[]; github_url: string | null; linkedin_url: string | null; discoverable: boolean;
  projects: { title: string; summary: string | null; tools: string[]; github_url: string | null; dashboard_url: string | null; problem: string | null; findings: string | null; recommendations: string | null }[];
  certificates: { code: string; programme_title: string; issued_on: string }[];
};

async function load(username: string): Promise<Portfolio | null> {
  const supabase = createPublicClient();
  if (!supabase || !/^[a-z0-9-]{3,30}$/i.test(username)) return null;
  const { data } = await supabase.rpc("get_public_portfolio", { uname: username });
  return (data as Portfolio | null) ?? null;
}

export async function generateMetadata({ params }: PageProps<"/portfolio/[username]">): Promise<Metadata> {
  const p = await load((await params).username);
  return p ? { title: `${p.full_name} · Portfolio`, description: p.headline ?? undefined } : { title: "Portfolio" };
}

export default function PortfolioPage({ params }: PageProps<"/portfolio/[username]">) {
  return (
    <Suspense fallback={<div className="container-x h-[70vh] py-20"><div className="h-full animate-pulse rounded-[18px] bg-mist" /></div>}>
      <View params={params} />
    </Suspense>
  );
}

async function View({ params }: { params: PageProps<"/portfolio/[username]">["params"] }) {
  const p = await load((await params).username);
  if (!p) notFound();
  const initials = (p.full_name ?? "?").split(/\s+/).map((s) => s[0]).slice(0, 2).join("").toUpperCase();

  return (
    <>
      <section className="bg-navy text-white">
        <div className="container-x py-16 lg:py-20">
          <p className="eyebrow !text-teal-light">DataForge verified portfolio</p>
          <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center">
            {p.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.avatar_url} alt="" className="h-24 w-24 rounded-full object-cover ring-4 ring-white/10" />
            ) : (
              <span className="flex h-24 w-24 items-center justify-center rounded-full bg-teal text-[28px] font-semibold">{initials}</span>
            )}
            <div>
              <h1 className="font-display text-[40px] font-semibold leading-none tracking-[-0.04em] sm:text-[52px]">{p.full_name}</h1>
              {p.headline && <p className="mt-3 text-[15px] text-white/75">{p.headline}</p>}
              <div className="mt-4 flex flex-wrap gap-4 text-[12.5px] text-white/70">
                {p.github_url && <a href={p.github_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-white"><GitBranch className="h-3.5 w-3.5" /> GitHub</a>}
                {p.linkedin_url && <a href={p.linkedin_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-white"><Link2 className="h-3.5 w-3.5" /> LinkedIn</a>}
                {p.discoverable && <span className="rounded-full bg-orange px-2.5 py-0.5 text-[11px] font-semibold text-navy">Open to opportunities</span>}
              </div>
            </div>
          </div>
          {p.bio && <p className="mt-8 max-w-[680px] whitespace-pre-line text-[14px] leading-relaxed text-white/80">{p.bio}</p>}
          {p.skills?.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-1.5">{p.skills.map((s) => <span key={s} className="rounded-md bg-white/10 px-2.5 py-1 text-[12px]">{s}</span>)}</div>
          )}
        </div>
      </section>

      <section className="container-x py-16">
        <h2 className="flex items-center gap-2 font-display text-[24px] font-semibold tracking-[-0.03em] text-navy"><BadgeCheck className="h-5 w-5 text-success" /> Verified projects</h2>
        <p className="mt-1 text-[13px] text-slate">Each project below was reviewed and approved by a DataForge instructor.</p>
        {p.projects.length ? (
          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            {p.projects.map((pr) => (
              <article key={pr.title} className="rounded-[18px] border border-line bg-white p-7">
                <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-navy">{pr.title}</h3>
                {pr.summary && <p className="mt-1.5 text-[13px] text-slate">{pr.summary}</p>}
                <div className="mt-4 flex flex-wrap gap-1.5">{pr.tools.map((t) => <span key={t} className="rounded-md border border-line px-2 py-0.5 text-[11px] text-slate">{t}</span>)}</div>
                {[["The problem", pr.problem], ["What was discovered", pr.findings], ["Recommendations", pr.recommendations]].map(([k, v]) => v && (
                  <div key={k} className="mt-5">
                    <p className="eyebrow !text-[10px]">{k}</p>
                    <p className="mt-1 line-clamp-5 whitespace-pre-line text-[13px] leading-relaxed text-ink">{v}</p>
                  </div>
                ))}
                <div className="mt-6 flex gap-4 border-t border-line pt-4 text-[12.5px]">
                  {pr.github_url && <a href={pr.github_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-medium text-teal-dark hover:underline"><GitBranch className="h-3.5 w-3.5" /> Code</a>}
                  {pr.dashboard_url && <a href={pr.dashboard_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-medium text-teal-dark hover:underline"><ExternalLink className="h-3.5 w-3.5" /> Live dashboard</a>}
                </div>
              </article>
            ))}
          </div>
        ) : <p className="mt-8 rounded-[18px] border border-dashed border-line py-12 text-center text-[13px] text-muted">Verified projects will appear here soon.</p>}

        {p.certificates.length > 0 && (
          <>
            <h2 className="mt-16 font-display text-[24px] font-semibold tracking-[-0.03em] text-navy">Certificates</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {p.certificates.map((c) => (
                <Link key={c.code} href={`/verify?code=${c.code}`} className="flex items-center gap-3 rounded-[18px] border border-line bg-white p-5 hover:border-navy">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Award className="h-4 w-4" /></span>
                  <span><span className="block text-[13px] font-medium text-navy">{c.programme_title}</span><span className="block font-mono text-[11px] text-muted">Verify · {c.code}</span></span>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
