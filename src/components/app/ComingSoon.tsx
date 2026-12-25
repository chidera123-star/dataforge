import Link from "next/link";
import { Hammer } from "lucide-react";

export function ComingSoon({ title, desc, back }: { title: string; desc?: string; back: string }) {
  return (
    <div className="mx-auto max-w-[1180px] animate-fade-up">
      <p className="text-[12px] text-muted">{title}</p>
      <h1 className="mt-1 font-display text-[30px] font-semibold tracking-[-0.035em] text-navy">{title}</h1>
      <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-line bg-white px-6 py-20 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ice text-teal-dark"><Hammer className="h-5 w-5" /></span>
        <p className="mt-5 text-[15px] font-medium text-navy">This section is being forged</p>
        {desc && <p className="mt-2 max-w-[420px] text-[13px] text-slate">{desc}</p>}
        <p className="mt-1 text-[12px] text-muted">The database tables are ready; the interface ships in the next build.</p>
        <Link href={back} className="btn btn-outline mt-6">Back to overview</Link>
      </div>
    </div>
  );
}
