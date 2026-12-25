import type { Metadata } from "next";
import { Suspense } from "react";
import { EnrolForm } from "@/components/forms/EnrolForm";
import { StatusChip } from "@/components/ui/StatusChip";
import { applicationStatuses } from "@/lib/content";

export const metadata: Metadata = { title: "Enrol now" };

const steps = [
  "Select a programme",
  "Complete this application",
  "We review your application",
  "Approved applicants activate their account",
  "Onboarding: profile, assessment and your pathway",
];

export default function EnrolPage() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_50%_at_0%_0%,rgba(14,154,167,0.10),transparent_70%),radial-gradient(35%_45%_at_100%_10%,rgba(242,107,33,0.08),transparent_70%)]" />
      <div className="container-x relative grid gap-14 py-20 lg:grid-cols-[1fr_1.15fr] lg:py-24">
        <div>
          <p className="eyebrow">Enrolment</p>
          <h1 className="display mt-5 text-[46px] sm:text-[60px]">
            Start your <span className="accent">journey.</span>
          </h1>
          <p className="mt-6 max-w-[420px] text-[14.5px] leading-relaxed text-slate">
            Applying takes about five minutes and there&apos;s no payment to apply. Complete beginners are welcome.
          </p>

          <ol className="mt-10 space-y-4">
            {steps.map((s, i) => (
              <li key={s} className="flex items-center gap-4">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${i === 1 ? "bg-orange text-navy" : "border border-line bg-white text-muted"}`}>
                  {i + 1}
                </span>
                <span className={`text-[13.5px] ${i === 1 ? "font-medium text-navy" : "text-slate"}`}>{s}</span>
              </li>
            ))}
          </ol>

          <div className="mt-12 border-t border-line pt-6">
            <p className="text-[12px] font-medium text-navy">You&apos;ll be emailed at every status change</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {applicationStatuses.map((s) => <StatusChip key={s.key} status={s.key} />)}
            </div>
          </div>
        </div>

        <Suspense fallback={<div className="card h-[640px] animate-pulse" />}>
          <EnrolForm />
        </Suspense>
      </div>
    </section>
  );
}
