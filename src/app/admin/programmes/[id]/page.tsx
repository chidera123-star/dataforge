import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { CohortForm, ProgrammeForm } from "@/components/app/admin-forms";
import { Empty, Page, PageHeader, Panel, Pill, Skeleton } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { dateShort } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Programme" };

export default function ProgrammeAdminPage({ params }: PageProps<"/admin/programmes/[id]">) {
  return (
    <Page>
      <Suspense fallback={<Skeleton h={720} />}>
        <Programme params={params} />
      </Suspense>
    </Page>
  );
}

async function Programme({ params }: { params: PageProps<"/admin/programmes/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: p }, { data: cohorts }, { count: modules }] = await Promise.all([
    supabase.from("programmes").select("*").eq("id", id).maybeSingle(),
    supabase.from("cohorts").select("id, name, starts_on, ends_on, format, enrolment_open, enrolments(count)").eq("programme_id", id).order("starts_on", { ascending: false, nullsFirst: false }),
    supabase.from("modules").select("id", { count: "exact", head: true }).eq("programme_id", id),
  ]);
  if (!p) notFound();

  return (
    <>
      <PageHeader
        eyebrow="Programme"
        back={{ href: "/admin/programmes", label: "Programmes" }}
        title={p.title}
        desc={`/programmes/${p.slug}`}
        action={<Link href={`/admin/courses?programme=${p.id}`} className="btn btn-outline">Curriculum · {modules ?? 0} modules</Link>}
      />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Panel title="Cohorts">
          {cohorts?.length ? (
            <ul className="divide-y divide-line">
              {cohorts.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/cohorts/${c.id}`} className="flex items-center justify-between gap-3 py-3 hover:opacity-80">
                    <span>
                      <span className="flex items-center gap-2 text-[13px] font-medium text-navy">{c.name} {c.enrolment_open && <Pill tone="teal">Enrolment open</Pill>}</span>
                      <span className="block text-[11.5px] text-muted">{dateShort(c.starts_on)} – {dateShort(c.ends_on)} · {c.format} · {(c.enrolments as { count: number }[])?.[0]?.count ?? 0} students</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty>No cohorts yet. Create the first one below.</Empty>}
          <div className="mt-6 border-t border-line pt-5">
            <h3 className="mb-3 text-[12.5px] font-semibold text-navy">New cohort</h3>
            <CohortForm programmeId={p.id} compact />
          </div>
        </Panel>
        <Panel title="Programme details">
          <ProgrammeForm p={p} />
        </Panel>
      </div>
    </>
  );
}
