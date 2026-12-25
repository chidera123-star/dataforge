import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { MiniChart } from "@/components/ui/MiniChart";
import { PageHero } from "@/components/ui/Section";
import { projectMustExplain, projects } from "@/lib/content";

export const metadata: Metadata = { title: "Projects" };

const chain = ["Student submits", "Instructor reviews", "Feedback", "Student corrects", "Instructor approves", "Verified in portfolio"];

export default function ProjectsPage() {
  return (
    <>
      <PageHero eyebrow="Real-world projects" title="Practise on" accent="real business problems.">
        Five industry projects and a final capstone. Every one is reviewed by an instructor, and only approved work appears as
        verified in your portfolio.
      </PageHero>

      <section className="bg-mist py-24">
        <div className="container-x grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <article key={p.title} className="overflow-hidden rounded-[18px] border border-line bg-white">
              <div className="border-b border-line p-6"><MiniChart kind={p.kind} className="h-[130px] w-full" /></div>
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-muted">{p.n}</span>
                  <span className="rounded-md border border-line px-2 py-0.5 text-[10.5px] text-slate">{p.tool}</span>
                </div>
                <h2 className="mt-3 text-[17px] font-semibold tracking-[-0.01em] text-navy">{p.title}</h2>
                <p className="mt-1 text-[13px] text-slate">{p.focus}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="py-24">
        <div className="container-x">
          <h2 className="display text-[40px] sm:text-[50px]">Every project <span className="accent">explains.</span></h2>
          <div className="mt-12 grid gap-px overflow-hidden rounded-[18px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {projectMustExplain.map((m, i) => (
              <div key={m} className="bg-white p-7">
                <span className="font-mono text-[11px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                <p className="mt-6 text-[16px] font-medium text-navy">{m}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-white py-24">
        <div className="container-x">
          <p className="eyebrow text-center">Project verification chain</p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
            {chain.map((c, i) => (
              <div key={c} className="flex items-center gap-2">
                <span className={`rounded-full border px-4 py-2 text-[12.5px] ${i === chain.length - 1 ? "border-teal bg-teal text-white" : "border-line bg-white text-navy"}`}>{c}</span>
                {i < chain.length - 1 && <ArrowRight className="h-3.5 w-3.5 text-muted" />}
              </div>
            ))}
          </div>
          <p className="mx-auto mt-8 max-w-[460px] text-center text-[13px] text-slate">
            Employers see actual work rather than relying only on a CV.
          </p>
        </div>
      </section>
    </>
  );
}
