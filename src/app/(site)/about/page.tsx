import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/ui/Section";
import { philosophy } from "@/lib/content";

export const metadata: Metadata = { title: "About us" };

const values = [
  { t: "Trustworthy", b: "We say what we can deliver and deliver it. We never promise employment; we promise preparation." },
  { t: "Practical", b: "Every concept is taught through a dataset, an exercise and a real business question." },
  { t: "Ambitious", b: "Beginners deserve serious training. We hold every learner to an industry standard." },
  { t: "Friendly", b: "Nobody is ‘behind’. The skills assessment is for placement, never for turning people away." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="About DataForge" title="Raw data, forged into" accent="career-ready skill.">
        DataForge Analytics Limited is a data analytics training, learning management, skills assessment and career development
        ecosystem, built around one idea: from zero to job-ready.
      </PageHero>

      <section className="py-24">
        <div className="container-x grid gap-16 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Our mission</p>
            <p className="mt-6 text-[24px] font-medium leading-[1.45] tracking-[-0.02em] text-navy">
              To develop practical data professionals: people who can take a messy business dataset and turn it into a decision.
            </p>
          </div>
          <div className="space-y-5 text-[14.5px] leading-relaxed text-slate">
            <p>
              Too many people learn data analytics from scattered videos and finish with knowledge but no evidence. DataForge is a
              single, structured place to learn, practise on realistic projects, get feedback from real instructors and mentors,
              and graduate with a verified portfolio.
            </p>
            <p>
              Our training is 100% online, combining self-paced lessons with live, instructor-led sessions. Learners are placed on
              a personalised pathway, move through Excel, SQL, Power BI and Python, and finish with a capstone project.
            </p>
            <Link href="/learning-pathway" className="inline-block text-[13.5px] text-teal-dark hover:underline">How the pathway works →</Link>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white py-24">
        <div className="container-x">
          <h2 className="display text-[40px] sm:text-[52px]">How we <span className="accent">teach.</span></h2>
          <div className="mt-12 grid gap-px overflow-hidden rounded-[18px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {philosophy.map((p, i) => (
              <div key={p.title} className="bg-white p-7">
                <p className="font-mono text-[11px] text-muted">0{i + 1}</p>
                <p className="mt-10 font-display text-[22px] font-semibold tracking-[-0.03em] text-navy">{p.title}</p>
                <p className="mt-1.5 text-[12.5px] text-slate">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24">
        <div className="container-x">
          <h2 className="display text-[40px] sm:text-[52px]">What we <span className="accent">stand for.</span></h2>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v) => (
              <div key={v.t} className="border-t border-navy pt-5">
                <p className="text-[15px] font-semibold text-navy">{v.t}</p>
                <p className="mt-2 text-[13px] leading-relaxed text-slate">{v.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
