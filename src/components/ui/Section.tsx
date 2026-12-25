import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

/** Big tight headline, optional italic-serif accent line, optional right-side link. */
export function SectionHeading({
  title,
  accent,
  eyebrow,
  link,
  align = "left",
  className = "",
}: {
  title: React.ReactNode;
  accent?: React.ReactNode;
  eyebrow?: string;
  link?: { href: string; label: string };
  align?: "left" | "center";
  className?: string;
}) {
  const centered = align === "center";
  return (
    <div className={`flex flex-col gap-6 ${centered ? "items-center text-center" : "md:flex-row md:items-end md:justify-between"} ${className}`}>
      <div>
        {eyebrow && <p className="eyebrow mb-5">{eyebrow}</p>}
        <h2 className="display text-[40px] sm:text-[52px]">
          {title}
          {accent && (
            <>
              <br />
              <span className="accent text-[46px] leading-[1.05] sm:text-[60px]">{accent}</span>
            </>
          )}
        </h2>
      </div>
      {link && (
        <Link href={link.href} className="group inline-flex items-center gap-2 text-[14px] text-teal-dark">
          {link.label}
          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

/** Hero for inner pages. */
export function PageHero({
  eyebrow,
  title,
  accent,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  accent?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_15%_0%,rgba(14,154,167,0.09),transparent_70%),radial-gradient(40%_50%_at_90%_10%,rgba(242,107,33,0.07),transparent_70%)]" />
      <div className="container-x relative py-24 text-center sm:py-28">
        <p className="eyebrow animate-fade-up">{eyebrow}</p>
        <h1 className="display mx-auto mt-6 max-w-[900px] animate-fade-up text-[46px] [animation-delay:60ms] sm:text-[68px]">
          {title} {accent && <span className="accent">{accent}</span>}
        </h1>
        {children && (
          <div className="mx-auto mt-6 max-w-[560px] animate-fade-up text-[15px] leading-relaxed text-slate [animation-delay:120ms]">
            {children}
          </div>
        )}
      </div>
    </section>
  );
}

export function Chip({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "teal" | "orange" | "royal" }) {
  const tones = {
    neutral: "border-line bg-white text-slate",
    teal: "border-teal/20 bg-ice text-teal-dark",
    orange: "border-orange/25 bg-orange-50 text-orange-600",
    royal: "border-royal/20 bg-royal/5 text-royal",
  };
  return <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${tones[tone]}`}>{children}</span>;
}
