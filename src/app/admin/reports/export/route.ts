import { NextResponse, type NextRequest } from "next/server";
import { getProgramme } from "@/lib/content";
import { getCohortReports, toCsv } from "@/lib/reports";
import { createClient } from "@/lib/supabase/server";

/** CSV downloads for admins. RLS also limits these reads to admins. */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.redirect(new URL("/login", request.url));
  const { data: me } = await supabase.from("profiles").select("role").eq("id", auth.user.id).maybeSingle();
  if (me?.role !== "admin") return new NextResponse("Forbidden", { status: 403 });

  const type = request.nextUrl.searchParams.get("type");
  let rows: (string | number | null)[][];
  if (type === "cohorts") {
    const r = await getCohortReports();
    rows = [["Cohort", "Students", "Avg progress %", "Completed", "Attendance %", "Avg grade %", "Verified projects", "Certificates"],
      ...r.map((c) => [c.label, c.students, c.avgProgress, c.completed, c.attendancePct, c.avgGrade, c.verifiedProjects, c.certificates])];
  } else if (type === "students") {
    const { data } = await supabase.from("profiles").select("full_name, email, phone, role, created_at, enrolments(progress, cohort:cohorts(name, programme:programmes(title)))").eq("role", "student").order("created_at");
    rows = [["Name", "Email", "Phone", "Joined", "Cohorts", "Progress %"]];
    for (const p of data ?? []) {
      const ens = (p.enrolments ?? []) as { progress: number; cohort: unknown }[];
      const names = ens.map((e) => {
        const c = (Array.isArray(e.cohort) ? e.cohort[0] : e.cohort) as { name: string; programme: { title: string } | { title: string }[] } | null;
        const pr = Array.isArray(c?.programme) ? c?.programme[0] : c?.programme;
        return c ? `${pr?.title ?? ""} ${c.name}`.trim() : "";
      });
      rows.push([p.full_name, p.email, p.phone, p.created_at.slice(0, 10), names.join("; "), ens.map((e) => e.progress).join("; ")]);
    }
  } else if (type === "applications") {
    const { data } = await supabase.from("applications").select("full_name, email, phone, programme_slug, skill_level, education, status, created_at").order("created_at");
    rows = [["Name", "Email", "Phone", "Programme", "Skill level", "Education", "Status", "Submitted"],
      ...(data ?? []).map((a) => [a.full_name, a.email, a.phone, getProgramme(a.programme_slug)?.title ?? a.programme_slug, a.skill_level, a.education, a.status, a.created_at.slice(0, 10)])];
  } else {
    return new NextResponse("Unknown report", { status: 400 });
  }

  return new NextResponse("﻿" + toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="dataforge-${type}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
