import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/server";

export type ProgrammeLive = {
  fee_amount: number | null;
  fee_currency: string | null;
  duration: string | null;
  next_cohort: { name: string; starts_on: string | null } | null;
};

/**
 * Admin-configurable programme details (fees, cohort dates). Cached for a few
 * minutes; returns null when Supabase isn't connected yet.
 */
export async function getProgrammeLive(slug: string): Promise<ProgrammeLive | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`programme:${slug}`);

  const supabase = createPublicClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("programmes")
    .select("id, fee_amount, fee_currency, duration, cohorts(name, starts_on, enrolment_open)")
    .eq("slug", slug)
    .maybeSingle();
  if (error || !data) return null;

  const today = new Date().toISOString().slice(0, 10);
  const cohorts = ((data.cohorts ?? []) as { name: string; starts_on: string | null; enrolment_open: boolean }[])
    .filter((c) => c.enrolment_open && (!c.starts_on || c.starts_on >= today))
    .sort((a, b) => (a.starts_on ?? "").localeCompare(b.starts_on ?? ""));

  return {
    fee_amount: data.fee_amount,
    fee_currency: data.fee_currency,
    duration: data.duration,
    next_cohort: cohorts[0] ? { name: cohorts[0].name, starts_on: cohorts[0].starts_on } : null,
  };
}

export function formatFee(amount: number | null, currency: string | null) {
  if (amount == null) return null;
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: currency ?? "NGN", maximumFractionDigits: 0 }).format(amount);
}

export function formatDate(d: string | null) {
  if (!d) return null;
  return new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export type Post = {
  slug: string; title: string; excerpt: string | null; body: string | null; tag: string | null;
  cover_url: string | null; read_minutes: number | null; published_at: string | null;
};

/** Published blog posts (Admin → Blog). Empty until Supabase is connected. */
export async function getPosts(): Promise<Post[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("posts")
    .select("slug, title, excerpt, body, tag, cover_url, read_minutes, published_at")
    .eq("is_published", true)
    .order("published_at", { ascending: false });
  return data ?? [];
}

export async function getPost(slug: string): Promise<Post | null> {
  const posts = await getPosts();
  return posts.find((p) => p.slug === slug) ?? null;
}
