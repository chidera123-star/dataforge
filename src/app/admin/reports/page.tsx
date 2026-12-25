import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Download } from "lucide-react";
import { Page, PageHeader, Panel, Progress, Skeleton, Stats, Table, TableEmpty, Td } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { applicationStatuses, getProgramme } from "@/lib/content";
import { money } from "@/lib/format";
import { getCohortReports } from "@/lib/reports";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <Page>
      <PageHeader
        eyebrow="Admin"
        title="Reports"
        desc="Organisation-wide performance, by cohort. Download any table as a spreadsheet."
        action={
          <>
            <a href="/admin/reports/export?type=cohorts" className="btn btn-outline"><Download className="h-3.5 w-3.5" /> Cohorts CSV</a>
            <a href="/admin/reports/export?type=students" className="btn btn-outline"><Download className="h-3.5 w-3.5" /> Students CSV</a>
            <a href="/admin/reports/export?type=applications" className="btn btn-outline"><Download className="h-3.5 w-3.5" /> Applications CSV</a>
          </>
        }
      />
      <Suspense fallback={<Skeleton h={640} />}>
        <Reports searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Reports({ searchParams }: { searchParams: PageProps<"/admin/reports">["searchParams"] }) {
  await requireAdmin();
  const raw = (await searchParams).cohort;
  const focus = typeof raw === "string" && /^[0-9a-f-]{36}$/.test(raw) ? raw : undefined;
  const supabase = await createClient();
  const [reports, { data: apps }, { data: paid }] = await Promise.all([
    getCohortReports(),
    supabase.from("applications").select("programme_slug, status, created_at"),
    supabase.from("payments").select("amount, paid_at").eq("status", "paid"),
  ]);
  const shown = focus ? reports.filter((r) => r.id === focus) : reports;
  const totalStudents = reports.reduce((n, r) => n + r.students, 0);
  const completed = reports.reduce((n, r) => n + r.completed, 0);

  const byProgramme = new Map<string, Record<string, number>>();
  (apps ?? []).forEach((a) => {
    const row = byProgramme.get(a.programme_slug) ?? {};
    row[a.status] = (row[a.status] ?? 0) + 1;
    row.total = (row.total ?? 0) + 1;
    byProgramme.set(a.programme_slug, row);
  });

  const months: { key: string; label: string; total: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - i);
    const key = d.toISOString().slice(0, 7);
    months.push({ key, label: d.toLocaleDateString("en-GB", { month: "short" }), total: (paid ?? []).filter((p) => (p.paid_at ?? "").startsWith(key)).reduce((n, p) => n + Number(p.amount), 0) });
  }
  const maxMonth = Math.max(1, ...months.map((m) => m.total));

  return (
    <>
      <Stats
        items={[
          { v: reports.length, l: "Cohorts" },
          { v: totalStudents, l: "Enrolments" },
          { v: totalStudents ? `${Math.round((completed / totalStudents) * 100)}%` : "—", l: "Completion rate" },
          { v: apps?.length ?? 0, l: "Applications received" },
        ]}
      />

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-navy">Cohort performance</h2>
          {focus && <Link href="/admin/reports" className="text-[12px] text-orange-600 hover:underline">Show all cohorts</Link>}
        </div>
        <Table head={["Cohort", "Students", "Avg progress", "Completed", "Attendance", "Avg grade", "Verified projects", "Certificates"]} minWidth={940} empty={!shown.length && <TableEmpty>No cohorts yet.</TableEmpty>}>
          {shown.map((r) => (
            <tr key={r.id}>
              <Td><Link href={`/admin/cohorts/${r.id}`} className="font-medium text-navy hover:underline">{r.label}</Link></Td>
              <Td className="text-slate">{r.students}</Td>
              <Td><div className="flex w-[120px] items-center gap-2"><Progress value={r.avgProgress} tone="navy" className="flex-1" /><span className="text-[11.5px] text-muted">{r.avgProgress}%</span></div></Td>
              <Td className="text-slate">{r.completed}</Td>
              <Td className="text-slate">{r.attendancePct == null ? "—" : `${r.attendancePct}%`}</Td>
              <Td className="text-slate">{r.avgGrade == null ? "—" : `${r.avgGrade}%`}</Td>
              <Td className="text-slate">{r.verifiedProjects}</Td>
              <Td className="text-slate">{r.certificates}</Td>
            </tr>
          ))}
        </Table>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Admissions by programme">
          {byProgramme.size ? (
            <table className="w-full text-left text-[12px]">
              <thead className="text-[10.5px] uppercase tracking-[0.12em] text-muted">
                <tr><th className="pb-2 font-medium">Programme</th><th className="pb-2 font-medium">Total</th>{applicationStatuses.filter((s) => ["approved", "enrolled", "rejected"].includes(s.key)).map((s) => <th key={s.key} className="pb-2 font-medium">{s.label}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...byProgramme.entries()].map(([slug, row]) => (
                  <tr key={slug}>
                    <td className="py-2 text-ink">{getProgramme(slug)?.short ?? slug}</td>
                    <td className="py-2 font-medium text-navy">{row.total}</td>
                    <td className="py-2 text-slate">{row.approved ?? 0}</td>
                    <td className="py-2 text-slate">{row.enrolled ?? 0}</td>
                    <td className="py-2 text-slate">{row.rejected ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="text-[12.5px] text-muted">No applications yet.</p>}
        </Panel>
        <Panel title="Revenue · last 6 months">
          <div className="flex h-[160px] items-end gap-3">
            {months.map((m) => (
              <div key={m.key} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex w-full flex-1 items-end"><div className="w-full rounded-t-md bg-navy" style={{ height: `${Math.max(2, (m.total / maxMonth) * 100)}%` }} title={money(m.total)} /></div>
                <span className="text-[11px] text-muted">{m.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-slate">Total {money(months.reduce((n, m) => n + m.total, 0))}</p>
        </Panel>
      </div>
    </>
  );
}
