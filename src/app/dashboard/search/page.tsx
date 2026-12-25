import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookOpen, ClipboardList, FolderKanban } from "lucide-react";
import { Empty, Page, PageHeader, Skeleton } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { projects } from "@/lib/content";
import { getEnrolments, getLearning } from "@/lib/student";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage({ searchParams }: PageProps<"/dashboard/search">) {
  return (
    <Page narrow>
      <Suspense fallback={<Skeleton h={320} />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/dashboard/search">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim().slice(0, 80);
  const viewer = await getViewer();
  const needle = q.toLowerCase();

  const [learning, enrolments] = await Promise.all([getLearning(viewer.id), getEnrolments(viewer.id)]);
  const lessons = learning.flatMap((p) =>
    p.stages.flatMap((s) => s.state === "locked" ? [] : s.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, where: `${s.area} · ${m.title}` })))),
  ).filter((l) => needle && (l.title.toLowerCase().includes(needle) || l.where.toLowerCase().includes(needle)));

  let assignments: { id: string; title: string }[] = [];
  const cohortIds = enrolments.map((e) => e.cohort.id);
  if (needle && cohortIds.length) {
    const supabase = await createClient();
    const { data } = await supabase.from("assignments").select("id, title").in("cohort_id", cohortIds).ilike("title", `%${needle.replace(/[%_]/g, "")}%`).limit(20);
    assignments = data ?? [];
  }
  const proj = projects.filter((p) => needle && (p.title.toLowerCase().includes(needle) || p.focus.toLowerCase().includes(needle)));
  const results = [
    ...lessons.map((l) => ({ href: `/dashboard/learning/${l.id}`, title: l.title, sub: l.where, Icon: BookOpen })),
    ...assignments.map((a) => ({ href: `/dashboard/assignments/${a.id}`, title: a.title, sub: "Assignment", Icon: ClipboardList })),
    ...proj.map((p) => ({ href: `/dashboard/projects/${p.key}`, title: p.title, sub: "Project", Icon: FolderKanban })),
  ];

  return (
    <>
      <PageHeader eyebrow="Search" title={q ? <>Results for &ldquo;{q}&rdquo;</> : "Search"} desc={q ? `${results.length} result${results.length === 1 ? "" : "s"}` : "Search your lessons, assignments and projects from the bar above."} />
      {q && (results.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {results.map((r) => (
            <li key={r.href}>
              <Link href={r.href} className="flex items-center gap-3 px-6 py-3.5 hover:bg-mist/60">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ice text-teal-dark"><r.Icon className="h-3.5 w-3.5" /></span>
                <span><span className="block text-[13px] font-medium text-navy">{r.title}</span><span className="block text-[11.5px] text-muted">{r.sub}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <Empty>Nothing matched. Try a different word.</Empty>)}
    </>
  );
}
