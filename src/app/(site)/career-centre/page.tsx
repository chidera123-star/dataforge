import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { PageHero } from "@/components/ui/Section";
import { careerModules, careerTracker } from "@/lib/content";

export const metadata: Metadata = { title: "Career centre" };

export default function CareerPage() {
  return (
    <>
      <PageHero eyebrow="Career development centre" title="Prepared for" accent="professional work.">
        CV, LinkedIn, GitHub, interviews and applications, tracked by a readiness score built from verified achievements.
      </PageHero>

      <section className="py-24">
        <div className="container-x">
          <h2 className="display text-[40px] sm:text-[50px]">Eight career <span className="accent">modules.</span></h2>
          <div className="mt-12 grid gap-px overflow-hidden rounded-[18px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {careerModules.map((m, i) => (
              <div key={m.title} className="bg-white p-7">
                <span className="font-mono text-[11px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                <p className="mt-8 text-[15.5px] font-semibold text-navy">{m.title}</p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate">{m.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white py-24">
        <div className="container-x grid gap-14 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Career readiness tracker</p>
            <h2 className="display mt-5 text-[40px] sm:text-[48px]">Earned, <span className="accent">not ticked.</span></h2>
            <p className="mt-6 max-w-[440px] text-[14px] leading-relaxed text-slate">
              Your score is calculated from verified achievements and configurable requirements. You can&apos;t tick your own boxes,
              which is exactly why employers can trust it.
            </p>
          </div>
          <div className="overflow-hidden rounded-[18px] border border-line">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-mist text-[11px] uppercase tracking-[0.14em] text-muted">
                <tr><th className="px-5 py-3 font-medium">Milestone</th><th className="px-5 py-3 font-medium">Verified by</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {careerTracker.map((c) => (
                  <tr key={c.item}>
                    <td className="flex items-center gap-2.5 px-5 py-3.5 text-navy"><Check className="h-3.5 w-3.5 text-teal" /> {c.item}</td>
                    <td className="px-5 py-3.5 text-slate">{c.verifiedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="py-24">
        <div className="container-x grid gap-10 md:grid-cols-2">
          <div className="card p-8">
            <p className="eyebrow">Mentorship</p>
            <p className="mt-5 text-[20px] font-medium tracking-[-0.015em] text-navy">A named mentor, alongside the course.</p>
            <ul className="mt-5 space-y-2.5 text-[13px] text-slate">
              {["Request and schedule sessions", "Ask questions between classes", "Get project reviews and recommendations", "Access mentorship resources"].map((x) => (
                <li key={x} className="flex gap-2.5"><Check className="mt-0.5 h-3.5 w-3.5 text-teal" />{x}</li>
              ))}
            </ul>
          </div>
          <div className="card p-8">
            <p className="eyebrow">For employers</p>
            <p className="mt-5 text-[20px] font-medium tracking-[-0.015em] text-navy">Discover talent with verified work.</p>
            <p className="mt-4 text-[13px] leading-relaxed text-slate">
              Browse public portfolios, filter by skills such as Power BI, SQL or dashboard development, review instructor-verified
              projects and contact students who have opted in to being discovered.
            </p>
            <Link href="/contact?subject=Employer%20partnership" className="btn btn-outline mt-6">Partner with us</Link>
          </div>
        </div>
        <p className="mt-10 text-center text-[11.5px] text-muted">
          We prepare students and connect them to opportunities. We do not guarantee employment.
        </p>
      </section>
    </>
  );
}
