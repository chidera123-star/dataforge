import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function PageHeader({
  eyebrow, title, desc, action, back,
}: { eyebrow: string; title: React.ReactNode; desc?: React.ReactNode; action?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="min-w-0">
        {back ? (
          <Link href={back.href} className="inline-flex items-center gap-1 text-[12px] text-muted hover:text-navy">
            <ArrowLeft className="h-3 w-3" /> {back.label}
          </Link>
        ) : (
          <p className="text-[12px] text-muted">{eyebrow}</p>
        )}
        <h1 className="mt-1 font-display text-[30px] font-semibold tracking-[-0.035em] text-navy">{title}</h1>
        {desc && <p className="mt-1 max-w-[640px] text-[13px] text-slate">{desc}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function Page({ children, narrow }: { children: React.ReactNode; narrow?: boolean }) {
  return <div className={`mx-auto ${narrow ? "max-w-[860px]" : "max-w-[1180px]"} animate-fade-up space-y-6`}>{children}</div>;
}

export function Panel({
  title, action, children, className = "", padded = true,
}: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; padded?: boolean }) {
  return (
    <section className={`rounded-2xl border border-line bg-white ${padded ? "p-6" : ""} ${className}`}>
      {(title || action) && (
        <div className={`flex items-center justify-between gap-3 ${padded ? "mb-4" : "border-b border-line px-6 py-4"}`}>
          {title && <h2 className="text-[13px] font-semibold text-navy">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-[12.5px] text-muted">
      <p>{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stats({ items, cols = 4 }: { items: { v: React.ReactNode; l: string; hot?: boolean }[]; cols?: 3 | 4 | 5 | 6 }) {
  const grid = { 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5", 6: "lg:grid-cols-6" }[cols];
  return (
    <div className={`grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line ${grid}`}>
      {items.map((s) => (
        <div key={s.l} className="bg-white p-5">
          <p className={`font-display text-[28px] font-semibold leading-none tracking-[-0.04em] ${s.hot ? "text-orange-600" : "text-navy"}`}>{s.v}</p>
          <p className="mt-2 text-[12px] text-muted">{s.l}</p>
        </div>
      ))}
    </div>
  );
}

const tones = {
  neutral: "bg-mist text-slate ring-line",
  teal: "bg-teal/10 text-teal-dark ring-teal/25",
  orange: "bg-orange/10 text-orange-600 ring-orange/25",
  royal: "bg-royal/10 text-royal ring-royal/25",
  success: "bg-success/10 text-success ring-success/25",
  warning: "bg-[#F5A524]/12 text-[#9a6200] ring-[#F5A524]/30",
  error: "bg-error/10 text-error ring-error/25",
  navy: "bg-navy text-white ring-navy",
} as const;
export type Tone = keyof typeof tones;

export function Pill({ tone = "neutral", children, dot = true }: { tone?: Tone; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${tones[tone]}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

// Shared status vocab: same colour for the same meaning everywhere
export const reviewStatus: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "neutral" },
  submitted: { label: "Submitted", tone: "royal" },
  revision_requested: { label: "Revision requested", tone: "orange" },
  approved: { label: "Approved", tone: "success" },
  graded: { label: "Graded", tone: "teal" },
  open: { label: "Open", tone: "warning" },
  scheduled: { label: "Scheduled", tone: "royal" },
  answered: { label: "Answered", tone: "success" },
  closed: { label: "Closed", tone: "neutral" },
  pending: { label: "Pending", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
  failed: { label: "Failed", tone: "error" },
  refunded: { label: "Refunded", tone: "neutral" },
};

export function StatePill({ status }: { status: string }) {
  const s = reviewStatus[status] ?? { label: status, tone: "neutral" as Tone };
  return <Pill tone={s.tone}>{s.label}</Pill>;
}

export function Progress({ value, tone = "teal", className = "" }: { value: number; tone?: "teal" | "navy" | "orange"; className?: string }) {
  const bar = { teal: "bg-teal", navy: "bg-navy", orange: "bg-orange" }[tone];
  return (
    <div className={`h-1.5 overflow-hidden rounded-full ${tone === "teal" ? "bg-ice" : "bg-mist"} ${className}`}>
      <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Table({ head, children, empty, minWidth = 760 }: { head: string[]; children: React.ReactNode; empty?: React.ReactNode; minWidth?: number }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="w-full text-left text-[12.5px]" style={{ minWidth }}>
        <thead className="bg-mist text-[10.5px] uppercase tracking-[0.14em] text-muted">
          <tr>{head.map((h) => <th key={h} className="px-5 py-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {empty}
    </div>
  );
}

export function TableEmpty({ children }: { children: React.ReactNode }) {
  return <p className="py-12 text-center text-[12.5px] text-muted">{children}</p>;
}

export function Td({ children, className = "" }: { children?: React.ReactNode; className?: string }) {
  return <td className={`px-5 py-3.5 align-top ${className}`}>{children}</td>;
}

export function Avatar({ name, url, size = 36 }: { name: string | null; url?: string | null; size?: number }) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  const ini = ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-ice font-semibold text-teal-dark" style={{ width: size, height: size, fontSize: size * 0.34 }}>
      {ini}
    </span>
  );
}

export function Skeleton({ h = 384 }: { h?: number }) {
  return <div className="animate-pulse rounded-2xl bg-white/70" style={{ height: h }} />;
}

/** Inline label + control for compact admin forms. */
export function Label({ text, children, className = "" }: { text: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{text}</span>
      {children}
    </label>
  );
}

export function Notice({ children, tone = "ice" }: { children: React.ReactNode; tone?: "ice" | "orange" }) {
  return (
    <div className={`rounded-xl px-4 py-3 text-[12.5px] ${tone === "ice" ? "bg-ice/70 text-navy" : "bg-orange-50 text-navy"}`}>{children}</div>
  );
}
