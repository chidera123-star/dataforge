import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { ProgrammeForm } from "@/components/app/admin-forms";
import { Page, PageHeader, Panel, Pill, Skeleton, Table, TableEmpty, Td } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { dateShort, money } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Programmes" };

export default function ProgrammesAdminPage() {
  return (
    <Page>
      <PageHeader eyebrow="Admin" title="Programmes and cohorts" desc="Fees, durations and cohort dates are set here and show on the public website automatically." />
      <Suspense fallback={<Skeleton h={520} />}>
        <Programmes />
      </Suspense>
    </Page>
  );
}

async function Programmes() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase
    .from("programmes")
    .select("id, slug, title, duration, fee_amount, fee_currency, is_published, cohorts(id, name, starts_on, enrolment_open, enrolments(count))")
    .order("sort_order");

  return (
    <>
      <Table head={["Programme", "Duration", "Fee", "Cohorts", "Next intake", ""]} empty={!data?.length && <TableEmpty>No programmes yet. Run the seed file or create one below.</TableEmpty>}>
        {(data ?? []).map((p) => {
          type C = { id: string; name: string; starts_on: string | null; enrolment_open: boolean; enrolments: { count: number }[] };
          const cohorts = (p.cohorts ?? []) as C[];
          const students = cohorts.reduce((n, c) => n + (c.enrolments?.[0]?.count ?? 0), 0);
          const next = cohorts.filter((c) => c.enrolment_open).sort((a, b) => (a.starts_on ?? "").localeCompare(b.starts_on ?? ""))[0];
          return (
            <tr key={p.id} className="hover:bg-mist/50">
              <Td>
                <Link href={`/admin/programmes/${p.id}`} className="font-medium text-navy hover:underline">{p.title}</Link>
                <span className="mt-0.5 flex items-center gap-2 text-[11.5px] text-muted">/{p.slug} {!p.is_published && <Pill>Hidden</Pill>}</span>
              </Td>
              <Td className="text-slate">{p.duration ?? "—"}</Td>
              <Td className="text-slate">{p.fee_amount == null ? <span className="text-orange-600">Not set</span> : money(p.fee_amount, p.fee_currency ?? "NGN")}</Td>
              <Td className="text-slate">{cohorts.length} · {students} students</Td>
              <Td className="text-slate">{next ? `${next.name} · ${dateShort(next.starts_on)}` : <span className="text-muted">None open</span>}</Td>
              <Td><Link href={`/admin/programmes/${p.id}`} className="inline-flex items-center gap-1 text-[12px] text-orange-600 hover:underline">Manage <ArrowRight className="h-3 w-3" /></Link></Td>
            </tr>
          );
        })}
      </Table>
      <Panel title="New programme">
        <ProgrammeForm />
      </Panel>
    </>
  );
}
