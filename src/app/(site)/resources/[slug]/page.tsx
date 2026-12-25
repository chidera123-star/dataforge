import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getPost, getPosts } from "@/lib/data";

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/resources/[slug]">): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return { title: post?.title ?? "Article", description: post?.excerpt ?? undefined };
}

export default async function ArticlePage({ params }: PageProps<"/resources/[slug]">) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  return (
    <article className="container-x max-w-[760px] py-16 lg:py-24">
      <Link href="/resources" className="inline-flex items-center gap-1 text-[12px] text-muted hover:text-navy"><ArrowLeft className="h-3 w-3" /> Resources</Link>
      <div className="mt-8 flex items-center gap-2 text-[11.5px] text-muted">
        {post.tag && <span className="rounded-md border border-line px-2 py-0.5 text-slate">{post.tag}</span>}
        {post.published_at && <span>{new Date(post.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</span>}
        {post.read_minutes && <span>· {post.read_minutes} min read</span>}
      </div>
      <h1 className="display mt-4 text-[38px] sm:text-[50px]">{post.title}</h1>
      {post.excerpt && <p className="mt-5 text-[16px] leading-relaxed text-slate">{post.excerpt}</p>}
      {post.cover_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.cover_url} alt="" className="mt-10 w-full rounded-[18px] border border-line object-cover" />
      )}
      <div className="mt-10 whitespace-pre-line text-[15px] leading-[1.8] text-ink">{post.body}</div>
      <div className="mt-16 rounded-[18px] bg-navy p-8 text-white">
        <p className="font-display text-[22px] font-semibold tracking-[-0.03em]">Ready to start from zero?</p>
        <p className="mt-2 text-[13px] text-white/70">Join a cohort and learn Excel, SQL, Power BI and Python with real projects.</p>
        <Link href="/enrol" className="btn btn-primary mt-5">Enrol now</Link>
      </div>
    </article>
  );
}
