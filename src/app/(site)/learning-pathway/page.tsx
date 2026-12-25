import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Circle, Lock } from "lucide-react";
import { PageHero } from "@/components/ui/Section";
import { pathway } from "@/lib/content";

export const metadata: Metadata = { title: "Learning pathway" };

const report = [
  { area: "Data Fundamentals", v: 75 },
  { area: "Excel", v: 65 },
  { area: "SQL", v: 25 },
  { area: "Power BI", v: 15 },
  { area: "Python", v: 10 },
];

const lesson = ["Video tutorial", "Written explanation", "Practical demonstration", "Dataset", "Downloadable files", "Exercise", "Quiz"];

export default function PathwayPage() {
  return (
    <>
      <PageHero eyebrow="Personalised learning pathway" title="Seven stages." accent="One clear route.">
        A short skills assessment shows where you are today. Your pathway takes it from there: one stage at a time, until
        you&apos;re ready for professional work.
      </PageHero>

      <section className="py-24">
        <div className="container-x">
          <div className="relative">
            <div className="absolute left-[19px] top-4 bottom-4 w-px bg-line md:left-1/2" />
            <ol className="space-y-6">
              {pathway.map((s, i) => {
                const state = i < 2 ? "completed" : i === 2 ? "active" : "locked";
                const Icon = state === "completed" ? CheckCircle2 : state === "active" ? Circle : Lock;
                return (
                  <li key={s.stage} className={`relative flex items-center gap-6 md:gap-0 ${i % 2 ? "md:flex-row-reverse" : ""}`}>
                    <div className="hidden flex-1 md:block" />
                    <span
                      className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-4 border-canvas ${
                        state === "completed" ? "bg-teal text-white" : state === "active" ? "bg-orange text-navy" : "bg-mist text-muted"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className={`flex-1 ${i % 2 ? "md:pr-10 md:text-right" : "md:pl-10"}`}>
                      <div className={`card inline-block w-full max-w-[420px] p-6 text-left ${state === "active" ? "border-orange/40" : ""}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] text-muted">Stage {s.stage}</span>
                          <span className={`text-[11px] font-medium capitalize ${state === "completed" ? "text-teal-dark" : state === "active" ? "text-orange-600" : "text-muted"}`}>{state}</span>
                        </div>
                        <p className="mt-3 font-display text-[22px] font-semibold tracking-[-0.03em] text-navy">{s.area}</p>
                        <p className="mt-1 text-[13px] text-slate">{s.outcome}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
          <p className="mt-10 text-center text-[12px] text-muted">
            Each stage contains lessons, videos, resources, exercises, quizzes, assignments and completion criteria. The sequence can be customised for each cohort.
          </p>
        </div>
      </section>

      <section className="border-y border-line bg-white py-24">
        <div className="container-x grid gap-14 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow">Skills assessment</p>
            <h2 className="display mt-5 text-[40px] sm:text-[50px]">A starting point, <span className="accent">not a test.</span></h2>
            <p className="mt-6 max-w-[460px] text-[14px] leading-relaxed text-slate">
              Answer questions on data fundamentals, Excel, SQL, Power BI, Python and analytical thinking. You get a performance
              report and recommended next steps. A beginner is not a less valuable student: the assessment only decides where you start.
            </p>
          </div>
          <div className="card p-7">
            <div className="flex items-baseline justify-between">
              <p className="text-[13px] font-medium text-navy">Example performance report</p>
              <p className="text-[12px] text-muted">Overall <span className="font-semibold text-navy">38/100</span> · Beginner</p>
            </div>
            <div className="mt-6 space-y-4">
              {report.map((r) => (
                <div key={r.area}>
                  <div className="flex justify-between text-[12.5px]"><span className="text-ink">{r.area}</span><span className="text-muted">{r.v}%</span></div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-ice"><div className="h-full rounded-full bg-teal" style={{ width: `${r.v}%` }} /></div>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-xl bg-ice/70 p-4 text-[12.5px] leading-relaxed text-slate">
              <span className="font-medium text-navy">Recommended next step:</span> start with Data Analytics Fundamentals, strengthen
              Excel, then progress to SQL and Power BI. You&apos;re in a great place to begin.
            </div>
          </div>
        </div>
      </section>

      <section className="py-24">
        <div className="container-x">
          <h2 className="display text-center text-[40px] sm:text-[50px]">Anatomy of a <span className="accent">lesson.</span></h2>
          <div className="mx-auto mt-12 flex max-w-[860px] flex-wrap justify-center gap-2">
            {lesson.map((l, i) => (
              <span key={l} className="rounded-full border border-line bg-white px-4 py-2 text-[13px] text-navy">
                <span className="mr-2 font-mono text-[10.5px] text-muted">{i + 1}</span>{l}
              </span>
            ))}
          </div>
          <p className="mx-auto mt-8 max-w-[480px] text-center text-[13px] text-slate">
            For example, an Excel lesson gives you a dataset to practise building pivot tables right after the walkthrough.
          </p>
          <div className="mt-12 text-center"><Link href="/enrol" className="btn btn-primary btn-lg">Start your pathway</Link></div>
        </div>
      </section>
    </>
  );
}
