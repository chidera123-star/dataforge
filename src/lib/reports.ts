import "server-only";
import { createClient } from "@/lib/supabase/server";
import { one, type One } from "@/lib/format";

export type CohortReport = {
  id: string; label: string; students: number; avgProgress: number; completed: number;
  attendancePct: number | null; avgGrade: number | null; verifiedProjects: number; certificates: number;
};

/** One row per cohort, built from the same records the dashboards use. */
export async function getCohortReports(onlyCohort?: string): Promise<CohortReport[]> {
  const supabase = await createClient();
  let cq = supabase.from("cohorts").select("id, name, programme_id, programme:programmes(title)").order("starts_on", { ascending: false, nullsFirst: false });
  if (onlyCohort) cq = cq.eq("id", onlyCohort);
  const now = new Date().toISOString();
  const [{ data: cohorts }, { data: enr }, { data: classes }, { data: att }, { data: asg }, { data: subs }, { data: projects }, { data: certs }] = await Promise.all([
    cq,
    supabase.from("enrolments").select("cohort_id, student_id, progress"),
    supabase.from("live_classes").select("id, cohort_id").lt("starts_at", now),
    supabase.from("attendance").select("live_class_id, student_id"),
    supabase.from("assignments").select("id, cohort_id"),
    supabase.from("submissions").select("assignment_id, student_id, grade"),
    supabase.from("portfolio_projects").select("student_id").eq("verified", true),
    supabase.from("certificates").select("student_id, programme_id").eq("revoked", false),
  ]);

  return (cohorts ?? []).map((c) => {
    const members = (enr ?? []).filter((e) => e.cohort_id === c.id);
    const ids = new Set(members.map((m) => m.student_id));
    const cls = new Set((classes ?? []).filter((x) => x.cohort_id === c.id).map((x) => x.id));
    const attended = (att ?? []).filter((a) => cls.has(a.live_class_id) && ids.has(a.student_id)).length;
    const asgIds = new Set((asg ?? []).filter((a) => a.cohort_id === c.id).map((a) => a.id));
    const grades = (subs ?? []).filter((s) => asgIds.has(s.assignment_id) && s.grade != null).map((s) => Number(s.grade));
    return {
      id: c.id,
      label: `${one(c.programme as One<{ title: string }>)?.title ?? "Programme"} · ${c.name}`,
      students: members.length,
      avgProgress: members.length ? Math.round(members.reduce((n, m) => n + m.progress, 0) / members.length) : 0,
      completed: members.filter((m) => m.progress >= 100).length,
      attendancePct: cls.size && members.length ? Math.round((attended / (cls.size * members.length)) * 100) : null,
      avgGrade: grades.length ? Math.round(grades.reduce((a, b) => a + b, 0) / grades.length) : null,
      verifiedProjects: (projects ?? []).filter((p) => ids.has(p.student_id)).length,
      certificates: (certs ?? []).filter((x) => ids.has(x.student_id) && x.programme_id === c.programme_id).length,
    };
  });
}

export function toCsv(rows: (string | number | null)[][]) {
  return rows
    .map((r) => r.map((v) => {
      const s = v == null ? "" : String(v);
      // Neutralise spreadsheet formulas and quote everything
      const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    }).join(","))
    .join("\r\n");
}
