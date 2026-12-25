import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import type { Programme } from "@/lib/content";

export function ProgrammeGrid({ items, highlight }: { items: Programme[]; highlight?: string }) {
  return (
    <div className="grid gap-px overflow-hidden rounded-[18px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
      {items.map((p) => {
        const hot = p.slug === highlight;
        return (
          <div
            key={p.slug}
            className={`relative flex flex-col p-7 ${hot ? "bg-gradient-to-b from-[#f0f9fa] to-white" : "bg-white"}`}
          >
            {hot && <div className="absolute inset-x-0 top-0 h-[2px] bg-teal" />}
            <div className="h-6">
              {hot && (
                <span className="inline-flex rounded-md border border-teal/25 bg-white px-2 py-0.5 text-[10.5px] font-medium text-teal-dark">
                  Start here
                </span>
              )}
            </div>
            <h3 className="mt-5 font-display text-[22px] font-semibold tracking-[-0.03em] text-navy">{p.short}</h3>
            <p className="mt-1 text-[12.5px] text-muted">{p.tagline}</p>

            <p className="mt-7 flex items-baseline gap-1.5">
              <span className="font-display text-[44px] font-semibold leading-none tracking-[-0.05em] text-navy">{p.duration}</span>
              <span className="text-[12.5px] text-muted">{p.durationUnit}</span>
            </p>
            <p className="mt-4 min-h-[60px] text-[12.5px] leading-relaxed text-slate">{p.summary.split(". ")[0].replace(/\.$/, "")}.</p>

            <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-[11.5px]">
              <span className="text-slate">Skills covered</span>
              <span className="tracking-[0.14em] text-muted">{p.skills.length} SKILLS</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {p.skills.slice(0, 4).map((s) => (
                <span key={s} className="rounded-md border border-line bg-white px-2 py-1 text-[10.5px] text-slate">{s}</span>
              ))}
            </div>

            <Link
              href={`/programmes/${p.slug}`}
              className={`mt-6 flex h-11 items-center justify-between rounded-lg px-4 text-[13px] font-medium transition-colors ${
                hot ? "bg-teal text-white hover:bg-teal-dark" : "border border-line text-navy hover:border-navy"
              }`}
            >
              Learn more
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>

            <p className="eyebrow mt-8 !text-[10px] !tracking-[0.16em]">What you&apos;ll be able to do</p>
            <ul className="mt-4 flex-1 space-y-3">
              {p.objectives.slice(0, 4).map((o) => (
                <li key={o} className="flex gap-2.5 text-[12.5px] leading-snug text-ink">
                  <Check className="mt-0.5 h-3 w-3 shrink-0 text-teal" />
                  {o}
                </li>
              ))}
            </ul>
            <p className="mt-8 border-t border-line pt-4 text-[11px] text-muted">
              {p.format} · {p.level}
            </p>
          </div>
        );
      })}
    </div>
  );
}
