import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { enrolApplicant, saveApplicationNotes } from "@/app/actions/admin";
import { updateApplicationStatus } from "@/app/actions/portal";
import { ActionForm, ActionSubmit } from "@/components/app/forms";
import { getCohorts } from "@/lib/admin";
import { StatusChip } from "@/components/ui/StatusChip";
import { requireAdmin } from "@/lib/auth";
import { applicationStatuses, getProgramme, type ApplicationStatus } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";
import { StatusSelect } from "./StatusSelect";

export const metadata: Metadata = { title: "Applications" };

export default function ApplicationsPage({ searchParams }: PageProps<"/admin/applications">) {
  return (
    <div className="mx-auto max-w-[1180px] animate-fade-up">
      <p className="text-[12px] text-muted">Admin</p>
      <h1 className="mt-1 font-display text-[30px] font-semibold tracking-[-0.035em] text-navy">Applications</h1>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-2xl bg-mist" />}>
        <Applications searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Applications({ searchParams }: { searchParams: PageProps<"/admin/applications">["searchParams"] }) {
  await requireAdmin();
  const raw = (await searchParams).status;
  const filter = applicationStatuses.find((s) => s.key === raw)?.key;

  const supabase = await createClient();
  let query = supabase
    .from("applications")
    .select("id, full_name, email, phone, programme_slug, programme_id, cohort_id, skill_level, education, reason, status, admin_notes, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (filter) query = query.eq("status", filter);
  const [{ data, error }, cohorts] = await Promise.all([query, getCohorts()]);

  return (
    <>
      <nav className="mt-6 flex flex-wrap gap-1.5" aria-label="Filter by status">
        <Link href="/admin/applications" className={`rounded-full px-3 py-1.5 text-[12px] ${!filter ? "bg-navy text-white" : "border border-line text-slate hover:border-navy"}`}>All</Link>
        {applicationStatuses.map((s) => (
          <Link key={s.key} href={`/admin/applications?status=${s.key}`} className={`rounded-full px-3 py-1.5 text-[12px] ${filter === s.key ? "bg-navy text-white" : "border border-line text-slate hover:border-navy"}`}>{s.label}</Link>
        ))}
      </nav>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[1040px] text-left text-[12.5px]">
          <thead className="bg-mist text-[10.5px] uppercase tracking-[0.14em] text-muted">
            <tr>
              <th className="px-5 py-3 font-medium">Applicant</th>
              <th className="px-5 py-3 font-medium">Programme</th>
              <th className="px-5 py-3 font-medium">Skill level</th>
              <th className="px-5 py-3 font-medium">Submitted</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Update</th>
              <th className="px-5 py-3 font-medium">Cohort</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(data ?? []).map((a, i) => (
              <tr key={a.id} className={i % 2 ? "bg-mist/40" : ""}>
                <td className="px-5 py-3.5">
                  <details>
                    <summary className="cursor-pointer list-none">
                      <span className="block font-medium text-navy">{a.full_name}</span>
                      <span className="block text-[11.5px] text-muted">{a.email}</span>
                    </summary>
                    <div className="mt-2 max-w-[320px] space-y-1 text-[11.5px] text-slate">
                      <p><span className="text-muted">Phone:</span> {a.phone}</p>
                      {a.education && <p><span className="text-muted">Education:</span> {a.education}</p>}
                      {a.reason && <p><span className="text-muted">Reason:</span> {a.reason}</p>}
                      <ActionForm action={saveApplicationNotes} className="space-y-2 pt-2">
                        <input type="hidden" name="id" value={a.id} />
                        <textarea name="admin_notes" rows={2} defaultValue={a.admin_notes ?? ""} placeholder="Internal notes (not shown to the applicant)" className="field !text-[12px]" />
                        <ActionSubmit className="btn btn-outline !h-7 !px-3 !text-[11.5px]">Save notes</ActionSubmit>
                      </ActionForm>
                    </div>
                  </details>
                </td>
                <td className="px-5 py-3.5 text-ink">{getProgramme(a.programme_slug)?.short ?? a.programme_slug}</td>
                <td className="px-5 py-3.5 text-slate">{a.skill_level ?? "—"}</td>
                <td className="px-5 py-3.5 text-slate">{new Date(a.created_at).toLocaleDateString("en-GB")}</td>
                <td className="px-5 py-3.5"><StatusChip status={a.status as ApplicationStatus} /></td>
                <td className="px-5 py-3.5">
                  <form action={updateApplicationStatus}>
                    <input type="hidden" name="id" value={a.id} />
                    <StatusSelect value={a.status} />
                  </form>
                </td>
                <td className="px-5 py-3.5">
                  {a.status === "enrolled" && a.cohort_id ? (
                    <span className="text-slate">{cohorts.find((c) => c.id === a.cohort_id)?.name ?? "Enrolled"}</span>
                  ) : a.status === "enrolled" || a.status === "approved" || a.status === "awaiting_payment" ? (
                    <ActionForm action={enrolApplicant} className="flex max-w-[260px] flex-col gap-1.5">
                      <input type="hidden" name="id" value={a.id} />
                      <div className="flex gap-1.5">
                        <select name="cohort_id" required className="field !h-8 !rounded-lg !text-[12px]" defaultValue="">
                          <option value="" disabled>Choose cohort</option>
                          {cohorts.filter((c) => !a.programme_id || c.programmeId === a.programme_id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                        <ActionSubmit className="btn btn-dark !h-8 !px-3 !text-[12px]">Enrol</ActionSubmit>
                      </div>
                    </ActionForm>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data?.length && <p className="py-14 text-center text-[13px] text-muted">{error ? "Couldn't load applications." : "No applications here yet."}</p>}
      </div>
      <p className="mt-3 text-[11.5px] text-muted">Changing a status automatically queues the matching email to the applicant. To enrol an approved applicant, choose a cohort and click Enrol.</p>
    </>
  );
}
