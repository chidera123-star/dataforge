import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { Page, PageHeader, Panel, Skeleton } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { careerModules } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { getCareerReadiness } from "@/lib/student";

export const metadata: Metadata = { title: "Career Centre" };

const actionFor: Record<string, { href: string; label: string }> = {
  cv: { href: "/dashboard/portfolio", label: "Upload CV" },
  linkedin: { href: "/dashboard/portfolio", label: "Add LinkedIn" },
  projects: { href: "/dashboard/projects", label: "Open projects" },
  github: { href: "/dashboard/portfolio", label: "Add GitHub" },
  assessment: { href: "/dashboard/assessments", label: "Assessment" },
  mock_interview: { href: "/dashboard/mentorship", label: "Ask mentor" },
};

export default function CareerPage() {
  return (
    <Page>
      <PageHeader eyebrow="Career Centre" title="Career centre" desc="Get ready for professional work. Your readiness score only counts achievements that have been verified." />
      <Suspense fallback={<Skeleton h={520} />}>
        <Career />
      </Suspense>
    </Page>
  );
}

async function Career() {
  const viewer = await getViewer();
  const settings = await getSettings();
  const { items, score } = await getCareerReadiness(viewer.id, settings);
  const r = 52;
  const c = 2 * Math.PI * r;

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <section className="flex flex-col items-center justify-center rounded-2xl border border-line bg-white p-8 text-center">
          <div className="relative h-[132px] w-[132px]">
            <svg width="132" height="132" viewBox="0 0 132 132" className="-rotate-90" aria-hidden="true">
              <circle cx="66" cy="66" r={r} fill="none" stroke="var(--color-ice)" strokeWidth="10" />
              <circle cx="66" cy="66" r={r} fill="none" stroke="var(--color-teal)" strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p className="font-display text-[34px] font-semibold leading-none tracking-[-0.04em] text-navy">{score}%</p>
              <p className="mt-1 text-[11px] text-muted">ready</p>
            </div>
          </div>
          <p className="mt-6 text-[13px] font-medium text-navy">Career readiness</p>
          <p className="mt-1 text-[12px] text-slate">{items.filter((i) => i.done).length} of {items.length} milestones verified</p>
        </section>

        <Panel title="Readiness tracker" padded={false}>
          <ul className="divide-y divide-line">
            {items.map((i) => (
              <li key={i.key} className="flex items-center justify-between gap-3 px-6 py-3.5">
                <div className="flex items-start gap-3">
                  {i.done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-line" />}
                  <div>
                    <p className="text-[13px] font-medium text-navy">{i.item}</p>
                    <p className="text-[11.5px] text-muted">{i.detail} · verified by {i.verifiedBy.toLowerCase()}</p>
                  </div>
                </div>
                {!i.done && <Link href={actionFor[i.key].href} className="btn btn-outline !h-8 shrink-0 !px-3 !text-[12px]">{actionFor[i.key].label}</Link>}
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <section>
        <h2 className="text-[13px] font-semibold text-navy">Career modules</h2>
        <div className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {careerModules.map((m, i) => (
            <div key={m.title} className="bg-white p-5">
              <p className="font-mono text-[11px] text-muted">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-2 text-[13px] font-medium text-navy">{m.title}</p>
              <p className="mt-1 text-[12px] text-slate">{m.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[12px] text-muted">
          We prepare you for professional work and connect you to opportunities; we don&apos;t guarantee employment. Ask your mentor to cover any module in a session.
        </p>
      </section>
    </>
  );
}
