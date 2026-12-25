import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { formatDate, formatFee, getProgrammeLive } from "@/lib/data";
import { getSignedInUserId } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getEnrolments } from "@/lib/student";
import { getProgramme, programmes } from "@/lib/content";

export function generateStaticParams() {
  return programmes.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/programmes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getProgramme(slug);
  return { title: p?.title ?? "Programme", description: p?.summary };
}

export default async function ProgrammePage({ params }: PageProps<"/programmes/[slug]">) {
  const { slug } = await params;
  const p = getProgramme(slug);
  if (!p) notFound();

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_70%_at_10%_0%,rgba(14,154,167,0.10),transparent_70%)]" />
        <div className="container-x relative grid gap-12 py-20 lg:grid-cols-[1.5fr_1fr] lg:py-24">
          <div>
            <Link href="/programmes" className="inline-flex items-center gap-1.5 text-[12.5px] text-muted hover:text-navy">
              <ArrowLeft className="h-3.5 w-3.5" /> All programmes
            </Link>
            <p className="eyebrow mt-10">{p.level} · {p.format}</p>
            <h1 className="display mt-5 text-[44px] sm:text-[60px]">{p.title}</h1>
            <p className="mt-6 max-w-[560px] text-[15px] leading-relaxed text-slate">{p.summary}</p>
            <p className="mt-4 max-w-[560px] text-[13px] text-muted"><span className="text-navy">Who it&apos;s for:</span> {p.audience}</p>
          </div>

          <aside className="card h-fit p-7 lg:sticky lg:top-24">
            <p className="flex items-baseline gap-1.5">
              <span className="font-display text-[48px] font-semibold leading-none tracking-[-0.05em] text-navy">{p.duration}</span>
              <span className="text-[13px] text-muted">{p.durationUnit}</span>
            </p>
            <Suspense fallback={<LiveDetailsSkeleton />}>
              <LiveDetails slug={p.slug} />
            </Suspense>
            <Suspense fallback={<div className="mt-6 h-12 animate-pulse rounded-xl bg-mist" />}>
              <ProgrammeAction slug={p.slug} />
            </Suspense>
          </aside>
        </div>
      </section>

      <section className="py-20">
        <div className="container-x">
        <div className="grid gap-px overflow-hidden rounded-[18px] border border-line bg-line md:grid-cols-2">
          <Block title="Skills covered">
            <div className="flex flex-wrap gap-2">
              {p.skills.map((s) => <span key={s} className="rounded-lg border border-line bg-white px-3 py-1.5 text-[12.5px] text-navy">{s}</span>)}
            </div>
          </Block>
          <Block title="Learning objectives"><Checks items={p.objectives} /></Block>
          <Block title="Entry requirements"><Checks items={p.requirements} /></Block>
          <Block title="What you get"><Checks items={p.benefits} /></Block>
        </div>
        </div>

        <div className="container-x mt-6">
          <div className="flex flex-col gap-4 rounded-[18px] border border-line bg-ice/60 p-7 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="eyebrow !text-teal-dark">Signature assignment</p>
              <p className="mt-2 text-[17px] font-medium text-navy">{p.assignment}</p>
            </div>
            <Link href="/projects" className="btn btn-outline">See example projects</Link>
          </div>
        </div>
      </section>
    </>
  );
}

async function LiveDetails({ slug }: { slug: string }) {
  const live = await getProgrammeLive(slug);
  const fee = formatFee(live?.fee_amount ?? null, live?.fee_currency ?? null);
  const start = formatDate(live?.next_cohort?.starts_on ?? null);
  return (
    <dl className="mt-6 divide-y divide-line border-y border-line text-[12.5px]">
      <Row k="Fee" v={fee ?? "Shared on application"} />
      <Row k="Next cohort" v={live?.next_cohort ? `${live.next_cohort.name}${start ? ` · ${start}` : ""}` : "To be announced"} />
      <Row k="Format" v="100% online, live + self-paced" />
    </dl>
  );
}

function LiveDetailsSkeleton() {
  return <div className="mt-6 h-[126px] animate-pulse rounded-lg bg-mist" />;
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right font-medium text-navy">{v}</dd>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white p-8">
      <p className="eyebrow !text-[10px]">{title}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}

function Checks({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((o) => (
        <li key={o} className="flex gap-3 text-[13.5px] leading-snug text-ink">
          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" /> {o}
        </li>
      ))}
    </ul>
  );
}

async function ProgrammeAction({ slug }: { slug: string }) {
  const userId = await getSignedInUserId();
  const enrolled = userId && (await getEnrolments(userId)).some((e) => e.programme.slug === slug);
  if (enrolled) {
    return (
      <>
        <Link href={`/dashboard/learning#${slug}`} className="btn btn-teal btn-lg mt-6 w-full">Continue learning</Link>
        <p className="mt-3 text-center text-xs text-teal-dark">You’re enrolled in this programme.</p>
      </>
    );
  }
  if (userId) {
    const supabase = await createClient();
    const { data, error } = await supabase.from("applications")
      .select("id").eq("user_id", userId).eq("programme_slug", slug)
      .neq("status", "rejected").limit(1);
    if (error || data?.length) {
      return <Link href="/dashboard/programmes" className="btn btn-teal btn-lg mt-6 w-full">My programmes</Link>;
    }
  }
  return (
    <>
      <Link href={`/enrol?programme=${slug}`} className="btn btn-primary btn-lg mt-6 w-full">Enrol in this programme</Link>
      <p className="mt-3 text-center text-[11px] text-muted">Takes about five minutes. No payment needed to apply.</p>
    </>
  );
}
