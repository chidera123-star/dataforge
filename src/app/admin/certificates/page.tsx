import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { issueCertificate, setCertificateRevoked } from "@/app/actions/admin";
import { ActionForm, ActionSubmit, Submit } from "@/components/app/forms";
import { Page, PageHeader, Pill, Skeleton, Table, TableEmpty, Td } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getCohorts, personName } from "@/lib/admin";
import { dateShort, one, type One } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Certificates" };

export default function CertificatesAdminPage({ searchParams }: PageProps<"/admin/certificates">) {
  return (
    <Page>
      <PageHeader
        eyebrow="Admin"
        title="Certificates"
        desc="Check eligibility, issue certificates and revoke them if needed. Every certificate can be verified publicly by its ID or QR code."
        action={<Link href="/verify" target="_blank" className="btn btn-outline">Public verification page</Link>}
      />
      <Suspense fallback={<Skeleton h={640} />}>
        <Certificates searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`flex items-center gap-1 whitespace-nowrap text-[11.5px] ${ok ? "text-teal-dark" : "text-muted"}`}>
      {ok ? <CheckCircle2 className="h-3 w-3" /> : <Circle className="h-3 w-3" />} {label}
    </span>
  );
}

async function Certificates({ searchParams }: { searchParams: PageProps<"/admin/certificates">["searchParams"] }) {
  await requireAdmin();
  const raw = (await searchParams).cohort;
  const cohorts = await getCohorts();
  const cohort = cohorts.find((c) => c.id === raw)?.id ?? cohorts[0]?.id;
  const supabase = await createClient();
  const settings = await getSettings();

  const [{ data: certs }, enr, classes, assignments] = await Promise.all([
    supabase.from("certificates").select("id, code, student_name, programme_title, issued_on, revoked, student_id, programme_id").order("issued_on", { ascending: false }).limit(200),
    cohort ? supabase.from("enrolments").select("id, progress, student_id, student:profiles(full_name, email)").eq("cohort_id", cohort) : Promise.resolve({ data: [] }),
    cohort ? supabase.from("live_classes").select("id").eq("cohort_id", cohort).lt("starts_at", new Date().toISOString()) : Promise.resolve({ data: [] }),
    cohort ? supabase.from("assignments").select("id").eq("cohort_id", cohort) : Promise.resolve({ data: [] }),
  ]);
  const enrolments = (enr.data ?? []) as { id: string; progress: number; student_id: string; student: One<{ full_name: string | null; email: string | null }> }[];
  const ids = enrolments.map((e) => e.student_id);
  const classIds = (classes.data ?? []).map((c: { id: string }) => c.id);
  const asgIds = (assignments.data ?? []).map((a: { id: string }) => a.id);

  const [att, subs, best, capstone] = ids.length
    ? await Promise.all([
        classIds.length ? supabase.from("attendance").select("student_id").in("live_class_id", classIds).in("student_id", ids) : Promise.resolve({ data: [] }),
        asgIds.length ? supabase.from("submissions").select("student_id, status").in("assignment_id", asgIds).in("student_id", ids) : Promise.resolve({ data: [] }),
        supabase.from("assessment_results").select("student_id, overall").in("student_id", ids),
        supabase.from("portfolio_projects").select("student_id").eq("project_key", "capstone").eq("verified", true).in("student_id", ids),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];
  const tally = (rows: { student_id: string }[]) => {
    const m = new Map<string, number>();
    rows.forEach((r) => m.set(r.student_id, (m.get(r.student_id) ?? 0) + 1));
    return m;
  };
  const attBy = tally((att.data ?? []) as { student_id: string }[]);
  // A submission sent back for revision doesn't count yet
  const subBy = tally(((subs.data ?? []) as { student_id: string; status: string }[]).filter((r) => r.status !== "revision_requested"));
  const bestBy = new Map<string, number>();
  ((best.data ?? []) as { student_id: string; overall: number }[]).forEach((r) => bestBy.set(r.student_id, Math.max(bestBy.get(r.student_id) ?? 0, r.overall)));
  const capBy = tally((capstone.data ?? []) as { student_id: string }[]);
  const programmeId = cohorts.find((c) => c.id === cohort)?.programmeId;
  const held = new Set((certs ?? []).filter((c) => !c.revoked && c.programme_id === programmeId).map((c) => c.student_id));

  return (
    <>
      <section className="space-y-3">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <h2 className="text-[13px] font-semibold text-navy">Eligibility</h2>
          <nav className="flex flex-wrap gap-1.5">
            {cohorts.map((c) => (
              <Link key={c.id} href={`/admin/certificates?cohort=${c.id}`} className={`rounded-full px-3 py-1.5 text-[12px] ${cohort === c.id ? "bg-navy text-white" : "border border-line text-slate hover:border-navy"}`}>{c.label}</Link>
            ))}
          </nav>
        </div>
        <Table head={["Student", "Requirements", "Issue"]} minWidth={860} empty={!enrolments.length && <TableEmpty>No students in this cohort.</TableEmpty>}>
          {enrolments.map((e) => {
            const s = one(e.student);
            const attPct = classIds.length ? Math.round(((attBy.get(e.student_id) ?? 0) / classIds.length) * 100) : 100;
            const checks = [
              { ok: e.progress >= 100, label: `Lessons ${e.progress}%` },
              { ok: (bestBy.get(e.student_id) ?? 0) >= settings.assessment_pass_mark, label: `Assessment ${bestBy.get(e.student_id) ?? "—"}` },
              { ok: (subBy.get(e.student_id) ?? 0) >= asgIds.length, label: `Assignments ${subBy.get(e.student_id) ?? 0}/${asgIds.length}` },
              { ok: (capBy.get(e.student_id) ?? 0) > 0, label: "Capstone" },
              { ok: attPct >= settings.attendance_required_pct, label: `Attendance ${classIds.length ? `${attPct}%` : "n/a"}` },
            ];
            const eligible = checks.every((c) => c.ok);
            return (
              <tr key={e.id}>
                <Td><Link href={`/admin/students/${e.student_id}`} className="font-medium text-navy hover:underline">{personName(s)}</Link></Td>
                <Td><div className="flex flex-wrap gap-x-3 gap-y-1">{checks.map((c) => <Check key={c.label} {...c} />)}</div></Td>
                <Td>
                  {held.has(e.student_id) ? <Pill tone="success">Issued</Pill> : (
                    <ActionForm action={issueCertificate} className="flex items-center gap-2">
                      <input type="hidden" name="enrolment_id" value={e.id} />
                      <ActionSubmit className={`btn !h-8 !px-3 !text-[12px] ${eligible ? "btn-dark" : "btn-outline"}`}>{eligible ? "Issue certificate" : "Issue anyway"}</ActionSubmit>
                    </ActionForm>
                  )}
                </Td>
              </tr>
            );
          })}
        </Table>
      </section>

      <section className="space-y-3">
        <h2 className="text-[13px] font-semibold text-navy">Issued certificates · {certs?.length ?? 0}</h2>
        <Table head={["ID", "Student", "Programme", "Issued", "Status", ""]} empty={!certs?.length && <TableEmpty>No certificates issued yet.</TableEmpty>}>
          {(certs ?? []).map((c) => (
            <tr key={c.id}>
              <Td><Link href={`/admin/certificates/${c.code}`} className="font-mono text-[12px] tracking-wider text-navy hover:underline">{c.code}</Link></Td>
              <Td><Link href={`/admin/students/${c.student_id}`} className="text-ink hover:underline">{c.student_name}</Link></Td>
              <Td className="text-slate">{c.programme_title}</Td>
              <Td className="text-slate">{dateShort(c.issued_on)}</Td>
              <Td>{c.revoked ? <Pill tone="error">Revoked</Pill> : <Pill tone="success">Valid</Pill>}</Td>
              <Td>
                <form action={setCertificateRevoked}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="revoked" value={c.revoked ? "0" : "1"} />
                  <Submit confirm={c.revoked ? undefined : `Revoke ${c.code}? Verification will show it as revoked.`}>{c.revoked ? "Reinstate" : "Revoke"}</Submit>
                </form>
              </Td>
            </tr>
          ))}
        </Table>
      </section>
    </>
  );
}
