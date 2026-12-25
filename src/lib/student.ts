import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { pathway, type ApplicationStatus } from "@/lib/content";
import { one, type One } from "@/lib/format";
import type { Settings } from "@/lib/settings";

export type Enrolment = {
  id: string;
  progress: number;
  enrolledAt: string;
  cohort: { id: string; name: string; starts_on: string | null; ends_on: string | null; format: string | null };
  programme: { id: string; title: string; slug: string; duration: string | null; level: string | null };
};

export const getEnrolments = cache(async (userId: string): Promise<Enrolment[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("enrolments")
    .select("id, progress, enrolled_at, cohort:cohorts(id, name, starts_on, ends_on, format, programme:programmes(id, title, slug, duration, level))")
    .eq("student_id", userId)
    .order("enrolled_at", { ascending: false });

  type Row = { id: string; name: string; starts_on: string | null; ends_on: string | null; format: string | null; programme: One<Enrolment["programme"]> };
  return (data ?? []).flatMap((e) => {
    const c = one(e.cohort as One<Row>);
    const p = one(c?.programme);
    if (!c || !p) return [];
    return [{ id: e.id, progress: e.progress, enrolledAt: e.enrolled_at, cohort: { id: c.id, name: c.name, starts_on: c.starts_on, ends_on: c.ends_on, format: c.format }, programme: p }];
  });
});

export type LessonItem = { id: string; title: string; duration_min: number | null; done: boolean };
export type StageItem = {
  stage: number;
  area: string;
  outcome: string;
  modules: { id: string; title: string; lessons: LessonItem[] }[];
  total: number;
  done: number;
  state: "completed" | "active" | "locked";
};
export type ProgrammeLearning = {
  enrolment: Enrolment;
  stages: StageItem[];
  next: (LessonItem & { moduleTitle: string; stage: number }) | null;
  totalLessons: number;
  doneLessons: number;
};

/** Curriculum for every enrolled programme, with Completed / Active / Locked stages. */
export const getLearning = cache(async (userId: string): Promise<ProgrammeLearning[]> => {
  const enrolments = await getEnrolments(userId);
  if (!enrolments.length) return [];
  const supabase = await createClient();
  const programmeIds = [...new Set(enrolments.map((e) => e.programme.id))];

  const [modulesRes, progressRes] = await Promise.all([
    supabase
      .from("modules")
      .select("id, programme_id, stage, title, sort_order, lessons(id, title, sort_order, duration_min, is_published)")
      .in("programme_id", programmeIds)
      .order("stage")
      .order("sort_order"),
    supabase.from("lesson_progress").select("lesson_id").eq("student_id", userId),
  ]);
  const done = new Set((progressRes.data ?? []).map((r) => r.lesson_id as string));

  type L = { id: string; title: string; sort_order: number; duration_min: number | null; is_published: boolean };
  const seen = new Set<string>();
  return enrolments
    .filter((e) => !seen.has(e.programme.id) && seen.add(e.programme.id))
    .map((enrolment) => {
      const mods = (modulesRes.data ?? []).filter((m) => m.programme_id === enrolment.programme.id);
      const byStage = new Map<number, StageItem>();
      for (const m of mods) {
        const lessons = ((m.lessons ?? []) as L[])
          .filter((l) => l.is_published)
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((l) => ({ id: l.id, title: l.title, duration_min: l.duration_min, done: done.has(l.id) }));
        if (!lessons.length) continue;
        const meta = pathway.find((p) => p.stage === m.stage);
        const stage: StageItem = byStage.get(m.stage) ?? {
          stage: m.stage, area: meta?.area ?? `Stage ${m.stage}`, outcome: meta?.outcome ?? "", modules: [], total: 0, done: 0, state: "locked",
        };
        stage.modules.push({ id: m.id, title: m.title, lessons });
        stage.total += lessons.length;
        stage.done += lessons.filter((l) => l.done).length;
        byStage.set(m.stage, stage);
      }
      const stages = [...byStage.values()].sort((a, b) => a.stage - b.stage);
      let activeFound = false;
      for (const s of stages) {
        if (s.done >= s.total) s.state = "completed";
        else if (!activeFound) { s.state = "active"; activeFound = true; }
        else s.state = "locked";
      }
      let next: ProgrammeLearning["next"] = null;
      for (const s of stages) {
        if (s.state !== "active") continue;
        for (const m of s.modules) {
          const l = m.lessons.find((x) => !x.done);
          if (l) { next = { ...l, moduleTitle: m.title, stage: s.stage }; break; }
        }
        break;
      }
      const totalLessons = stages.reduce((n, s) => n + s.total, 0);
      const doneLessons = stages.reduce((n, s) => n + s.done, 0);
      return { enrolment, stages, next, totalLessons, doneLessons };
    });
});

export async function getStudentOverview(userId: string) {
  const supabase = await createClient();
  const now = new Date().toISOString();
  const enrolments = await getEnrolments(userId);
  const cohortIds = enrolments.map((e) => e.cohort.id);

  const [appRes, lessonsRes, resultRes, projectsRes, learning] = await Promise.all([
    supabase.from("applications").select("id, status, programme_slug, created_at").order("created_at", { ascending: false }).limit(3),
    supabase.from("lesson_progress").select("lesson_id", { count: "exact", head: true }).eq("student_id", userId),
    supabase.from("assessment_results").select("overall, level, breakdown, taken_at").eq("student_id", userId).order("taken_at", { ascending: false }).limit(1),
    supabase.from("portfolio_projects").select("id, verified").eq("student_id", userId),
    getLearning(userId),
  ]);

  let classes: { id: string; title: string; starts_at: string; meeting_url: string | null }[] = [];
  let pending: { id: string; title: string; due_at: string | null }[] = [];
  if (cohortIds.length) {
    const [cls, asg, subs] = await Promise.all([
      supabase.from("live_classes").select("id, title, starts_at, meeting_url").in("cohort_id", cohortIds).gte("starts_at", new Date(Date.now() - 2 * 3600e3).toISOString()).order("starts_at").limit(3),
      supabase.from("assignments").select("id, title, due_at").in("cohort_id", cohortIds).order("due_at", { nullsFirst: false }),
      supabase.from("submissions").select("assignment_id").eq("student_id", userId),
    ]);
    classes = cls.data ?? [];
    const submitted = new Set((subs.data ?? []).map((s) => s.assignment_id));
    pending = (asg.data ?? []).filter((a) => !submitted.has(a.id) && (!a.due_at || a.due_at > now)).slice(0, 4);
  }

  return {
    enrolments,
    learning,
    applications: (appRes.data ?? []) as { id: string; status: ApplicationStatus; programme_slug: string; created_at: string }[],
    lessonsCompleted: lessonsRes.count ?? 0,
    latestResult: resultRes.data?.[0] as { overall: number; level: string | null; breakdown: Record<string, number>; taken_at: string } | undefined,
    projects: projectsRes.data ?? [],
    classes,
    pending,
  };
}

export type ReadinessItem = { key: string; item: string; verifiedBy: string; done: boolean; detail: string };

/** Career readiness from verified achievements only (Flow Guide, section 12). */
export async function getCareerReadiness(userId: string, settings: Settings) {
  const supabase = await createClient();
  const [records, projects, results, profile] = await Promise.all([
    supabase.from("career_records").select("item, verified_at, note").eq("student_id", userId),
    supabase.from("portfolio_projects").select("id, github_url").eq("student_id", userId).eq("verified", true),
    supabase.from("assessment_results").select("overall").eq("student_id", userId).order("overall", { ascending: false }).limit(1),
    supabase.from("profiles").select("github_url, linkedin_url, cv_url").eq("id", userId).maybeSingle(),
  ]);
  const rec = new Map((records.data ?? []).map((r) => [r.item as string, r]));
  const verified = projects.data ?? [];
  const best = results.data?.[0]?.overall ?? null;
  const github = profile.data?.github_url;
  const linkedRepos = verified.filter((p) => p.github_url).length;
  const need = settings.required_projects;

  const items: ReadinessItem[] = [
    { key: "cv", item: "CV completed", verifiedBy: "Career team or mentor review", done: rec.has("cv"), detail: rec.has("cv") ? "Reviewed" : profile.data?.cv_url ? "Uploaded, awaiting review" : "Upload your CV" },
    { key: "linkedin", item: "LinkedIn optimised", verifiedBy: "Review against checklist", done: rec.has("linkedin"), detail: rec.has("linkedin") ? "Reviewed" : profile.data?.linkedin_url ? "Added, awaiting review" : "Add your LinkedIn URL" },
    { key: "projects", item: `${need === 3 ? "Three" : need} projects completed`, verifiedBy: "Instructor-approved projects", done: verified.length >= need, detail: `${Math.min(verified.length, need)} of ${need} approved` },
    { key: "github", item: "GitHub portfolio created", verifiedBy: "Linked repositories", done: Boolean(github) && linkedRepos > 0, detail: github ? `${linkedRepos} verified project${linkedRepos === 1 ? "" : "s"} linked to GitHub` : "Add your GitHub profile" },
    { key: "assessment", item: "Technical assessment passed", verifiedBy: "Assessment result", done: best != null && best >= settings.assessment_pass_mark, detail: best == null ? "Not taken yet" : `Best score ${best}/100 · pass mark ${settings.assessment_pass_mark}` },
    { key: "mock_interview", item: "Mock interview completed", verifiedBy: "Mentor or instructor record", done: rec.has("mock_interview"), detail: rec.has("mock_interview") ? "Recorded" : "Request one from your mentor" },
  ];
  const score = Math.round((items.filter((i) => i.done).length / items.length) * 100);
  return { items, score };
}
