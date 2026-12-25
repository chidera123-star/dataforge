import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/ui/Section";
import { MiniChart } from "@/components/ui/MiniChart";
import { articles } from "@/lib/content";
import { getPosts } from "@/lib/data";

export const metadata: Metadata = { title: "Resources" };

const kinds = ["bars", "line", "donut", "area", "scatter", "funnel"] as const;

export default async function ResourcesPage() {
  const posts = await getPosts();
  return (
    <>
      <PageHero eyebrow="Resources" title="Articles and" accent="tutorials.">
        Practical guides for beginners and career changers. New pieces are published by our instructors every month.
      </PageHero>
      <section className="py-24">
        <div className="container-x grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p, i) => (
            <Link key={p.slug} href={`/resources/${p.slug}`} className="group overflow-hidden rounded-[18px] border border-line bg-white transition-colors hover:border-navy">
              <div className="border-b border-line bg-mist/50">
                {p.cover_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.cover_url} alt="" className="h-[158px] w-full object-cover" />
                ) : (
                  <div className="p-6"><MiniChart kind={kinds[i % kinds.length]} className="h-[110px] w-full" /></div>
                )}
              </div>
              <div className="p-6">
                <div className="flex items-center gap-2 text-[11px] text-muted">
                  {p.tag && <span className="rounded-md border border-line px-2 py-0.5 text-slate">{p.tag}</span>}
                  {p.read_minutes && <span>{p.read_minutes} min read</span>}
                </div>
                <h2 className="mt-3 text-[16px] font-semibold leading-snug tracking-[-0.01em] text-navy group-hover:underline">{p.title}</h2>
                {p.excerpt && <p className="mt-2 line-clamp-2 text-[12.5px] text-slate">{p.excerpt}</p>}
              </div>
            </Link>
          ))}
          {articles.filter((a) => !posts.some((p) => p.slug === a.slug)).slice(0, Math.max(0, 6 - posts.length)).map((a, i) => (
            <article key={a.slug} className="group overflow-hidden rounded-[18px] border border-line bg-white">
              <div className="border-b border-line bg-mist/50 p-6"><MiniChart kind={kinds[i % kinds.length]} className="h-[110px] w-full" /></div>
              <div className="p-6">
                <div className="flex items-center gap-2 text-[11px] text-muted">
                  <span className="rounded-md border border-line px-2 py-0.5 text-slate">{a.tag}</span>
                  <span>{a.read} read</span>
                </div>
                <h2 className="mt-3 text-[16px] font-semibold leading-snug tracking-[-0.01em] text-navy">{a.title}</h2>
                <p className="mt-3 text-[12px] text-muted">Coming soon</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
