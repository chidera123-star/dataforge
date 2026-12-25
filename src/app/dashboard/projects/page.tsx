import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { Page, PageHeader, Pill, Skeleton, StatePill, Stats } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { projectMustExplain, projects } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <Page>
      <PageHeader eyebrow="Projects" title="Real-world projects" desc="Five business analytics projects and a final capstone. Approved projects appear as verified in your portfolio." />
      <Suspense fallback={<Skeleton h={480} />}>
        <Projects />
      </Suspense>
    </Page>
  );
}

async function Projects() {
  const viewer = await getViewer();
  const supabase = await createClient();
  const { data } = await supabase.from("portfolio_projects").select("project_key, title, status, verified, feedback").eq("student_id", viewer.id);
  const mine = new Map((data ?? []).filter((p) => p.project_key).map((p) => [p.project_key as string, p]));

  return (
    <>
      <Stats
        items={[
          { v: projects.length, l: "Projects in the programme" },
          { v: [...mine.values()].filter((p) => p.status === "submitted").length, l: "Awaiting review" },
          { v: [...mine.values()].filter((p) => p.status === "revision_requested").length, l: "Need changes", hot: [...mine.values()].some((p) => p.status === "revision_requested") },
          { v: [...mine.values()].filter((p) => p.verified).length, l: "Verified" },
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => {
          const m = mine.get(p.key);
          return (
            <Link key={p.key} href={`/dashboard/projects/${p.key}`} className="group flex flex-col rounded-2xl border border-line bg-white p-6 transition-colors hover:border-teal">
              <div className="flex items-start justify-between">
                <span className="font-mono text-[12px] text-muted">{p.n}</span>
                {m ? (m.verified ? <Pill tone="success"><BadgeCheck className="h-3 w-3" /> Verified</Pill> : <StatePill status={m.status} />) : <Pill>Not started</Pill>}
              </div>
              <h2 className="mt-4 text-[15px] font-semibold text-navy">{m?.title && m.title !== p.title ? m.title : p.title}</h2>
              <p className="mt-1 flex-1 text-[12.5px] text-slate">{p.focus}</p>
              <p className="mt-5 flex items-center justify-between border-t border-line pt-4 text-[12px]">
                <span className="text-muted">Suggested tool: {p.tool}</span>
                <span className="flex items-center gap-1 font-medium text-teal-dark">{m ? "Open" : "Start"} <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" /></span>
              </p>
            </Link>
          );
        })}
      </div>
      <section className="rounded-2xl border border-line bg-white p-6">
        <h2 className="text-[13px] font-semibold text-navy">Every project must explain</h2>
        <ol className="mt-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {projectMustExplain.map((s, i) => (
            <li key={s} className="rounded-xl bg-mist px-3 py-3 text-[12px] text-ink"><span className="block font-mono text-[11px] text-muted">{i + 1}</span>{s}</li>
          ))}
        </ol>
      </section>
    </>
  );
}
