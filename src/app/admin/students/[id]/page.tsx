import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CheckCircle2, Circle, ExternalLink } from "lucide-react";
import { enrolStudent, removeEnrolment, setMentor, setPortfolioApproval, setRole, toggleCareerRecord } from "@/app/actions/admin";
import { ActionForm, ActionSubmit, AutoSelect, Submit } from "@/components/app/forms";
import { Avatar, Empty, Page, PageHeader, Panel, Pill, Progress, Skeleton, StatePill } from "@/components/app/ui";
import { StatusChip } from "@/components/ui/StatusChip";
import { requireAdmin } from "@/lib/auth";
import { getCohorts, getPeople, personName } from "@/lib/admin";
import { getProgramme, type ApplicationStatus } from "@/lib/content";
import { dateShort, dateTime, money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { getCareerReadiness } from "@/lib/student";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Student" };

export default function StudentPage({ params }: PageProps<"/admin/students/[id]">) {
  return (
    <Page>
      <Suspense fallback={<Skeleton h={720} />}>
        <Student params={params} />
      </Suspense>
    </Page>
  );
}

async function Student({ params }: { params: PageProps<"/admin/students/[id]">["params"] }) {
  const viewer = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("profiles")
    .select("id, full_name, email, phone, role, avatar_url, headline, username, github_url, linkedin_url, cv_url, portfolio_approved, discoverable, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();

  const [cohorts, mentors, settings, enr, mentorLink, apps, results, subs, projects, certs, payments, attendance] = await Promise.all([
    getCohorts(),
    getPeople("mentor"),
    getSettings(),
    supabase.from("enrolments").select("id, progress, enrolled_at, cohort_id").eq("student_id", id),
    supabase.from("mentor_assignments").select("mentor_id").eq("student_id", id).maybeSingle(),
    supabase.from("applications").select("id, programme_slug, status, created_at").ilike("email", p.email ?? "").order("created_at", { ascending: false }),
    supabase.from("assessment_results").select("overall, level, taken_at").eq("student_id", id).order("taken_at", { ascending: false }).limit(5),
    supabase.from("submissions").select("id, status, grade, submitted_at, assignment:assignments(title)").eq("student_id", id).order("submitted_at", { ascending: false }),
    supabase.from("portfolio_projects").select("id, title, status, verified").eq("student_id", id),
    supabase.from("certificates").select("code, programme_title, issued_on, revoked").eq("student_id", id),
    supabase.from("payments").select("id, amount, currency, status, paid_at, created_at").or(`student_id.eq.${id},payer_email.eq."${(p.email ?? "").toLowerCase().replace(/"/g, "")}"`),
    supabase.from("attendance").select("live_class_id").eq("student_id", id),
  ]);
  const readiness = await getCareerReadiness(id, settings);
  const enrolments = enr.data ?? [];
  const enrolledIds = new Set(enrolments.map((e) => e.cohort_id));
  const isSelf = viewer.id === id;
  const grades = (subs.data ?? []).filter((s) => s.grade != null);

  return (
    <>
      <PageHeader
        eyebrow="Student"
        back={{ href: "/admin/students", label: "Students" }}
        title={
          <span className="flex items-center gap-3">
            <Avatar name={p.full_name || p.email} url={p.avatar_url} size={44} />
            {p.full_name || p.email}
          </span>
        }
        desc={[p.email, p.phone, `Joined ${dateShort(p.created_at)}`].filter(Boolean).join(" · ")}
        action={
          isSelf ? <Pill tone="orange">You</Pill> : (
            <form action={setRole} className="flex items-center gap-2">
              <input type="hidden" name="id" value={p.id} />
              <span className="text-[12px] text-muted">Role</span>
              <AutoSelect name="role" value={p.role} label="Role" options={["student", "instructor", "mentor", "admin", "employer"].map((r) => ({ value: r, label: r[0].toUpperCase() + r.slice(1) }))} />
            </form>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Cohorts">
          {enrolments.length ? (
            <ul className="divide-y divide-line">
              {enrolments.map((e) => {
                const c = cohorts.find((x) => x.id === e.cohort_id);
                return (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/cohorts/${e.cohort_id}`} className="text-[13px] font-medium text-navy hover:underline">{c?.label ?? "Cohort"}</Link>
                      <div className="mt-1.5 flex items-center gap-2"><Progress value={e.progress} className="w-40" /><span className="text-[11.5px] text-muted">{e.progress}%</span></div>
                    </div>
                    <form action={removeEnrolment}>
                      <input type="hidden" name="id" value={e.id} />
                      <Submit confirm="Remove this student from the cohort? Their progress records stay.">Remove</Submit>
                    </form>
                  </li>
                );
              })}
            </ul>
          ) : <Empty>Not enrolled in any cohort.</Empty>}
          <ActionForm action={enrolStudent} className="mt-4 flex gap-2">
            <input type="hidden" name="student_id" value={p.id} />
            <select name="cohort_id" required defaultValue="" className="field !h-9">
              <option value="" disabled>Enrol in a cohort…</option>
              {cohorts.filter((c) => !enrolledIds.has(c.id)).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <ActionSubmit className="btn btn-dark !h-9 shrink-0">Enrol</ActionSubmit>
          </ActionForm>
        </Panel>

        <Panel title="Mentor">
          <form action={setMentor} className="flex items-center gap-3">
            <input type="hidden" name="student_id" value={p.id} />
            <AutoSelect
              name="mentor_id"
              value={mentorLink.data?.mentor_id ?? ""}
              label="Mentor"
              className="field !h-9"
              options={[{ value: "", label: "No mentor assigned" }, ...mentors.map((m) => ({ value: m.id, label: personName(m) }))]}
            />
          </form>
          {!mentors.length && <p className="mt-2 text-[12px] text-muted">No mentors yet. Give someone the Mentor role on the <Link href="/admin/mentors" className="text-orange-600 hover:underline">Mentors</Link> page.</p>}

          <h3 className="mt-6 text-[12.5px] font-semibold text-navy">Public portfolio</h3>
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-[12.5px] text-slate">
              {p.username ? <Link href={`/portfolio/${p.username}`} target="_blank" className="inline-flex items-center gap-1 text-teal-dark hover:underline">/portfolio/{p.username} <ExternalLink className="h-3 w-3" /></Link> : "No username chosen yet"}
              {p.discoverable && <span className="ml-2"><Pill tone="royal">Open to employers</Pill></span>}
            </p>
            <form action={setPortfolioApproval}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="approved" value={p.portfolio_approved ? "0" : "1"} />
              <Submit className={p.portfolio_approved ? "btn btn-outline !h-8 !px-3 !text-[12px]" : "btn btn-dark !h-8 !px-3 !text-[12px]"}>{p.portfolio_approved ? "Unpublish" : "Approve portfolio"}</Submit>
            </form>
          </div>
        </Panel>
      </div>

      <Panel title={`Career readiness · ${readiness.score}%`}>
        <ul className="grid gap-2 sm:grid-cols-2">
          {readiness.items.map((i) => {
            const manual = ["cv", "linkedin", "mock_interview"].includes(i.key);
            const evidence = i.key === "cv" ? p.cv_url : i.key === "linkedin" ? p.linkedin_url : null;
            return (
              <li key={i.key} className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
                <div className="flex items-start gap-2.5">
                  {i.done ? <CheckCircle2 className="mt-0.5 h-4 w-4 text-teal" /> : <Circle className="mt-0.5 h-4 w-4 text-line" />}
                  <div>
                    <p className="text-[12.5px] font-medium text-navy">{i.item}</p>
                    <p className="text-[11px] text-muted">
                      {i.detail}
                      {evidence && <> · <a href={evidence} target="_blank" rel="noreferrer" className="text-teal-dark hover:underline">open</a></>}
                    </p>
                  </div>
                </div>
                {manual && (
                  <form action={toggleCareerRecord}>
                    <input type="hidden" name="student_id" value={p.id} />
                    <input type="hidden" name="item" value={i.key} />
                    <input type="hidden" name="done" value={i.done ? "1" : "0"} />
                    <Submit>{i.done ? "Undo" : "Verify"}</Submit>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-[11.5px] text-muted">Projects, GitHub and the assessment are verified automatically from approved work and results.</p>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Assignments" action={<span className="text-[11.5px] text-muted">{grades.length ? `Avg grade ${Math.round(grades.reduce((n, s) => n + Number(s.grade), 0) / grades.length)}%` : ""} · {attendance.data?.length ?? 0} classes attended</span>}>
          {subs.data?.length ? (
            <ul className="divide-y divide-line">
              {subs.data.slice(0, 8).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
                  <span className="text-ink">{(Array.isArray(s.assignment) ? s.assignment[0] : s.assignment as { title: string } | null)?.title}</span>
                  <span className="flex items-center gap-2">{s.grade != null && <span className="font-medium text-navy">{Number(s.grade)}%</span>}<StatePill status={s.status} /></span>
                </li>
              ))}
            </ul>
          ) : <Empty>No submissions yet.</Empty>}
        </Panel>
        <Panel title="Projects">
          {projects.data?.length ? (
            <ul className="divide-y divide-line">
              {projects.data.map((pr) => (
                <li key={pr.id} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
                  <Link href={`/admin/projects?id=${pr.id}`} className="text-ink hover:underline">{pr.title}</Link>
                  {pr.verified ? <Pill tone="success">Verified</Pill> : <StatePill status={pr.status} />}
                </li>
              ))}
            </ul>
          ) : <Empty>No projects yet.</Empty>}
        </Panel>
        <Panel title="Assessments">
          {results.data?.length ? (
            <ul className="divide-y divide-line">
              {results.data.map((r) => (
                <li key={r.taken_at} className="flex items-center justify-between py-2.5 text-[12.5px]">
                  <span className="text-slate">{dateTime(r.taken_at)}</span>
                  <span className="flex items-center gap-2"><span className="font-medium text-navy">{r.overall}/100</span>{r.level && <Pill>{r.level}</Pill>}</span>
                </li>
              ))}
            </ul>
          ) : <Empty>No assessment taken.</Empty>}
        </Panel>
        <Panel title="Applications, payments and certificates">
          <ul className="space-y-2 text-[12.5px]">
            {(apps.data ?? []).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3"><span className="text-ink">{getProgramme(a.programme_slug)?.short ?? a.programme_slug} application · {dateShort(a.created_at)}</span><StatusChip status={a.status as ApplicationStatus} /></li>
            ))}
            {(payments.data ?? []).map((pay) => (
              <li key={pay.id} className="flex items-center justify-between gap-3"><span className="text-ink">Payment {money(pay.amount, pay.currency)} · {dateShort(pay.paid_at ?? pay.created_at)}</span><StatePill status={pay.status} /></li>
            ))}
            {(certs.data ?? []).map((c) => (
              <li key={c.code} className="flex items-center justify-between gap-3"><span className="text-ink">Certificate · {c.programme_title}</span><span className="font-mono text-[11.5px] text-muted">{c.code}{c.revoked ? " (revoked)" : ""}</span></li>
            ))}
            {!apps.data?.length && !payments.data?.length && !certs.data?.length && <li className="text-muted">Nothing yet.</li>}
          </ul>
        </Panel>
      </div>
    </>
  );
}
