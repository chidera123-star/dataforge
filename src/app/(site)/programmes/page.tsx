import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProgrammeGrid } from "@/components/home/ProgrammeGrid";
import { PageHero, SectionHeading } from "@/components/ui/Section";
import { coreTracks, programmes } from "@/lib/content";

export const metadata: Metadata = { title: "Programmes" };

const faqs = [
  { q: "Do I need any experience?", a: "No. The Professional programme and the Excel track start from zero. The skills assessment places you on the right stage of the pathway." },
  { q: "Is everything online?", a: "Yes, 100%. Self-paced lessons are combined with live instructor-led sessions, which are recorded for anyone who misses them." },
  { q: "How much time do I need each week?", a: "Plan for around 8 to 10 hours: live classes, lessons, and practical exercises." },
  { q: "Will I get a job at the end?", a: "We can't promise employment, and nobody honestly can. We prepare you thoroughly, help you build verified proof of your skills, and connect you to opportunities." },
];

export default function ProgrammesPage() {
  const flagship = programmes.find((p) => p.featured)!;
  return (
    <>
      <PageHero eyebrow="Training programmes" title="Pick a track." accent="Start at zero.">
        Every programme is beginner friendly, 100% online and built around practical work on real business data.
      </PageHero>

      <section className="py-24">
        <div className="container-x">
          <Link
            href={`/programmes/${flagship.slug}`}
            className="group grid gap-8 overflow-hidden rounded-[18px] border border-line bg-white p-8 transition-shadow hover:shadow-[0_30px_60px_-40px_rgba(11,31,58,0.4)] md:grid-cols-[1.4fr_1fr] md:p-10"
          >
            <div>
              <span className="inline-flex rounded-md border border-orange/30 bg-orange-50 px-2 py-0.5 text-[10.5px] font-medium text-orange-600">
                Flagship · Recommended for beginners
              </span>
              <h2 className="mt-5 font-display text-[32px] font-semibold leading-tight tracking-[-0.035em] text-navy">{flagship.title}</h2>
              <p className="mt-3 max-w-[520px] text-[14px] leading-relaxed text-slate">{flagship.summary}</p>
              <div className="mt-6 flex flex-wrap gap-1.5">
                {flagship.skills.map((s) => (
                  <span key={s} className="rounded-md border border-line px-2 py-1 text-[11px] text-slate">{s}</span>
                ))}
              </div>
            </div>
            <div className="flex flex-col justify-between rounded-xl bg-mist p-6">
              <dl className="grid grid-cols-2 gap-5 text-[12px]">
                {[["Duration", `${flagship.duration} ${flagship.durationUnit}`], ["Format", flagship.format], ["Level", flagship.level], ["Projects", "5 + capstone"]].map(([k, v]) => (
                  <div key={k}><dt className="text-muted">{k}</dt><dd className="mt-1 font-medium text-navy">{v}</dd></div>
                ))}
              </dl>
              <span className="mt-8 inline-flex items-center gap-2 text-[13px] font-medium text-navy">
                View programme <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </Link>

          <div className="mt-16">
            <SectionHeading title="Or focus on" accent="one skill." />
            <div className="mt-10">
              <ProgrammeGrid items={coreTracks} highlight="excel-for-data-analysis" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-white py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <h2 className="display text-[40px]">Questions, <span className="accent">answered.</span></h2>
          <div className="divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[14.5px] font-medium text-navy">
                  {f.q}
                  <span className="ml-4 text-[18px] font-light text-muted transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-[560px] text-[13.5px] leading-relaxed text-slate">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
