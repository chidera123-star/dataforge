import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Compass, FolderKanban, GraduationCap, Hammer, Sprout, Users } from "lucide-react";
import { ForgeSlider } from "@/components/home/ForgeSlider";
import { PixelField } from "@/components/home/PixelField";
import { ProductShowcase } from "@/components/home/ProductShowcase";
import { ProgrammeGrid } from "@/components/home/ProgrammeGrid";
import { MiniChart } from "@/components/ui/MiniChart";
import { SectionHeading } from "@/components/ui/Section";
import { careerTracker, coreTracks, journey, philosophy, programmes, projects, tools, whyChoose } from "@/lib/content";

const whyIcons = [Sprout, Hammer, FolderKanban, Users, GraduationCap, Compass];
const phases = ["Join", "Learn", "Prove", "Graduate"] as const;

export default function Home() {
  const flagship = programmes.find((p) => p.featured)!;

  return (
    <>
      {/* 1 ─ Hero */}
      <section className="relative">
        <div className="relative overflow-hidden">
        <PixelField />
        <div className="container-x relative pb-24 pt-24 text-center sm:pt-28">
          <p className="eyebrow animate-fade-up">From zero to job-ready</p>
          <h1 className="display mx-auto mt-7 max-w-[860px] animate-fade-up text-[52px] [animation-delay:60ms] sm:text-[84px]">
            Your journey into
            <br />
            <span className="text-orange">data analytics</span>
            <br />
            starts here.
          </h1>
          <p className="mx-auto mt-8 max-w-[480px] animate-fade-up text-[16px] leading-[1.7] text-slate [animation-delay:120ms]">
            From zero experience to industry-ready data skills. Learn, practise, build projects and prepare for your career.
          </p>
          <div className="mt-10 flex animate-fade-up flex-wrap items-center justify-center gap-3 [animation-delay:180ms]">
            <Link href="/enrol" className="btn btn-primary btn-lg">Start your journey</Link>
            <Link href="/programmes" className="btn btn-ghost btn-lg">Explore programmes</Link>
          </div>
          <p className="mt-6 text-[11.5px] text-muted">100% online · Beginner friendly · Live and self-paced</p>
        </div>
        </div>

        <div className="container-x relative pb-24">
          <ProductShowcase />
        </div>
      </section>

      {/* Tools marquee */}
      <section className="border-y border-line bg-white py-12">
        <div className="container-x">
          <div className="flex items-center gap-4">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-line" />
            <p className="text-[13px] text-slate">The tools you&apos;ll master</p>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-line" />
          </div>
        </div>
        <div className="mask-fade-x mt-9 overflow-hidden">
          <div className="flex w-max animate-marquee gap-16 pr-16">
            {[...tools, ...tools].map((t, i) => (
              <span key={i} className="font-display text-[22px] font-semibold tracking-[-0.03em] text-navy/35">
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 2 ─ About */}
      <section className="py-28 sm:py-36">
        <div className="container-x">
          <h2 className="display mx-auto max-w-[760px] text-center text-[42px] sm:text-[64px]">
            A <span className="accent">better way</span> to start a career in data.
          </h2>
          <div className="mt-20 grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <div>
              <p className="eyebrow">About DataForge</p>
              <p className="mt-5 text-[22px] font-medium leading-[1.45] tracking-[-0.015em] text-navy">
                DataForge Analytics Limited is a training, learning and career development ecosystem for people who want to
                work with data, even if they are starting from nothing.
              </p>
              <p className="mt-5 max-w-[460px] text-[14px] leading-relaxed text-slate">
                We are committed to developing practical data professionals. Every learner follows a structured pathway, works on
                real business problems, and leaves with evidence of what they can do, not just a certificate.
              </p>
              <Link href="/about" className="group mt-8 inline-flex items-center gap-2 text-[13.5px] text-teal-dark">
                More about us <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[18px] border border-line bg-line">
              {philosophy.map((p, i) => (
                <div key={p.title} className="bg-white p-7">
                  <p className="font-mono text-[11px] text-muted">0{i + 1}</p>
                  <p className="mt-8 font-display text-[22px] font-semibold tracking-[-0.03em] text-navy">{p.title}</p>
                  <p className="mt-1.5 text-[12.5px] text-slate">{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3 ─ Why choose */}
      <section className="pb-28 sm:pb-36">
        <div className="container-x">
          <SectionHeading title="Every skill." accent="One place." link={{ href: "/enrol", label: "Start your journey" }} />
          <div className="mt-14 grid gap-px overflow-hidden rounded-[18px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {whyChoose.map((w, i) => {
              const Icon = whyIcons[i];
              return (
                <div key={w.title} className="group bg-white p-8 transition-colors hover:bg-[#fcfdfe]">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white transition-colors group-hover:border-teal/40 group-hover:bg-ice">
                    <Icon className="h-4 w-4 text-teal-dark" />
                  </span>
                  <h3 className="mt-10 text-[16px] font-semibold tracking-[-0.01em] text-navy">{w.title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-slate">{w.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Forge interaction */}
      <section className="pb-28 sm:pb-36">
        <div className="container-x">
          <SectionHeading
            title="Raw data in."
            accent="Job-ready skill out."
            link={{ href: "/learning-pathway", label: "See the pathway" }}
          />
          <div className="mt-14">
            <ForgeSlider />
          </div>
        </div>
      </section>

      {/* 4 ─ Programmes */}
      <section className="pb-28 sm:pb-36">
        <div className="container-x">
          <h2 className="display text-center text-[42px] sm:text-[60px]">
            Good training.
            <br />
            <span className="accent text-[48px] sm:text-[68px]">A track that fits.</span>
          </h2>

          <Link
            href={`/programmes/${flagship.slug}`}
            className="group mt-14 flex flex-col gap-6 overflow-hidden rounded-[18px] border border-navy bg-navy p-8 text-white transition-shadow hover:shadow-[0_30px_60px_-30px_rgba(11,31,58,0.6)] md:flex-row md:items-center md:justify-between"
          >
            <div>
              <span className="inline-flex rounded-md border border-orange/40 bg-orange/10 px-2 py-0.5 text-[10.5px] font-medium text-orange">
                Flagship programme
              </span>
              <h3 className="mt-4 font-display text-[26px] font-semibold tracking-[-0.03em]">{flagship.title}</h3>
              <p className="mt-2 max-w-[560px] text-[13px] leading-relaxed text-white/65">{flagship.summary}</p>
            </div>
            <div className="flex shrink-0 items-center gap-8">
              <p className="flex items-baseline gap-1.5">
                <span className="font-display text-[48px] font-semibold leading-none tracking-[-0.05em]">{flagship.duration}</span>
                <span className="text-[12.5px] text-white/55">{flagship.durationUnit}</span>
              </p>
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-orange text-navy transition-transform group-hover:translate-x-1">
                <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </Link>

          <div className="mt-4">
            <ProgrammeGrid items={coreTracks} highlight="excel-for-data-analysis" />
          </div>
          <p className="mt-6 text-center text-[11.5px] text-muted">
            Fees and cohort dates are confirmed on each programme page.
          </p>
        </div>
      </section>

      {/* 5 ─ Learning journey */}
      <section className="border-y border-line bg-white py-28 sm:py-36">
        <div className="container-x">
          <SectionHeading
            eyebrow="The student journey"
            title="Ten steps."
            accent="Zero to job-ready."
            link={{ href: "/learning-pathway", label: "Explore the pathway" }}
          />
          <div className="mt-16 grid gap-10 lg:grid-cols-4">
            {phases.map((phase, pi) => (
              <div key={phase}>
                <div className="flex items-center gap-3">
                  <span className={`h-2 w-2 rounded-full ${pi === 3 ? "bg-orange" : "bg-teal"}`} style={{ opacity: pi === 3 ? 1 : 0.45 + pi * 0.25 }} />
                  <p className="text-[11px] font-semibold tracking-[0.22em] text-navy uppercase">{phase}</p>
                  <span className="h-px flex-1 bg-line" />
                </div>
                <ol className="mt-6 space-y-6">
                  {journey.filter((j) => j.phase === phase).map((j) => (
                    <li key={j.n} className="flex gap-4">
                      <span className="font-mono text-[11px] leading-[22px] text-muted">{String(j.n).padStart(2, "0")}</span>
                      <div>
                        <p className="text-[14px] font-medium text-navy">{j.title}</p>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-slate">{j.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6 ─ Projects showcase */}
      <section className="bg-mist py-28 sm:py-36">
        <div className="container-x">
          <SectionHeading title="Real business problems." accent="Real portfolio work." link={{ href: "/projects", label: "All projects" }} />
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <Link
                key={p.title}
                href="/projects"
                className="group overflow-hidden rounded-[18px] border border-line bg-white transition-all hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-30px_rgba(11,31,58,0.35)]"
              >
                <div className="border-b border-line bg-[linear-gradient(180deg,#fbfcfd,#fff)] p-6">
                  <MiniChart kind={p.kind} className="h-[120px] w-full" />
                </div>
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-muted">{p.n}</span>
                    <span className="rounded-md border border-line px-2 py-0.5 text-[10.5px] text-slate">{p.tool}</span>
                  </div>
                  <h3 className="mt-3 text-[16px] font-semibold tracking-[-0.01em] text-navy">{p.title}</h3>
                  <p className="mt-1 text-[12.5px] text-slate">{p.focus}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7 ─ Career development */}
      <section className="py-28 sm:py-36">
        <div className="container-x grid gap-14 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow">Career development</p>
            <h2 className="display mt-5 text-[40px] sm:text-[52px]">
              Prepared for <span className="accent">professional work.</span>
            </h2>
            <p className="mt-6 max-w-[440px] text-[14px] leading-relaxed text-slate">
              Your career readiness score is calculated from verified achievements, not boxes you tick yourself. When it says
              you are ready, employers can trust it.
            </p>
            <Link href="/career-centre" className="group mt-8 inline-flex items-center gap-2 text-[13.5px] text-teal-dark">
              Visit the career centre <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
          <div className="card p-7">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-medium text-navy">Career readiness</p>
              <p className="font-display text-[28px] font-semibold tracking-[-0.04em] text-teal-dark">70%</p>
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-ice">
              <div className="h-full w-[70%] rounded-full bg-teal" />
            </div>
            <ul className="mt-7 divide-y divide-line">
              {careerTracker.map((c, i) => {
                const done = i < 4;
                return (
                  <li key={c.item} className="flex items-center justify-between py-3.5">
                    <span className="flex items-center gap-3">
                      <span className={`flex h-5 w-5 items-center justify-center rounded-full ${done ? "bg-teal text-white" : "border border-line text-transparent"}`}>
                        <Check className="h-3 w-3" />
                      </span>
                      <span className={`text-[13px] ${done ? "text-navy" : "text-slate"}`}>{c.item}</span>
                    </span>
                    <span className="hidden text-[11px] text-muted sm:block">{c.verifiedBy}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-[11px] text-muted">Illustrative example.</p>
          </div>
        </div>
      </section>

      {/* 9 ─ Final CTA (testimonials hidden until real, consented ones exist) */}
      <section className="px-4 pb-24 sm:px-6">
        <div className="relative mx-auto max-w-[1200px] overflow-hidden rounded-[26px] bg-navy px-6 py-24 text-center sm:py-28">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_70%_at_15%_100%,rgba(14,154,167,0.35),transparent_70%),radial-gradient(40%_60%_at_90%_0%,rgba(242,107,33,0.25),transparent_70%)]" />
          <div className="relative">
            <h2 className="display mx-auto max-w-[760px] text-[42px] !text-white sm:text-[64px]">
              Your data career starts with <span className="accent">one decision.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-[420px] text-[14px] text-white/60">
              Applications for the next cohort are open. It takes about five minutes.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Link href="/enrol" className="btn btn-primary btn-lg">Enrol now</Link>
              <Link href="/contact" className="btn btn-lg text-white hover:text-orange">Talk to admissions</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
