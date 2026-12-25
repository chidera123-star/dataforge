"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { pathway } from "@/lib/content";
import { fromLocalInput, isHttpUrl, one, type One } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "./types";

// ── helpers ─────────────────────────────────────────────────────
const str = (f: FormData, k: string, max = 5000) => String(f.get(k) ?? "").trim().slice(0, max);
const uuid = (f: FormData, k: string) => {
  const v = str(f, k, 40);
  return /^[0-9a-f-]{36}$/.test(v) ? v : null;
};
const num = (f: FormData, k: string) => {
  const v = str(f, k, 30).replace(/,/g, "");
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
};
const bool = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";
/** Empty → null, valid http(s) → value, anything else → undefined (invalid). */
const url = (f: FormData, k: string) => {
  const v = str(f, k, 600);
  return v ? (isHttpUrl(v) ? v : undefined) : null;
};
const fail = (message = "Something went wrong. Please try again."): FormState => ({ error: message });
const done = (message = "Saved."): FormState => {
  refresh();
  return { ok: true, message };
};
const ROLES = ["student", "instructor", "mentor", "admin", "employer"] as const;

async function db() {
  const viewer = await requireAdmin();
  return { viewer, supabase: await createClient() };
}

// ── Applications ────────────────────────────────────────────────
export async function saveApplicationNotes(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const id = uuid(form, "id");
  if (!id) return fail();
  const { error } = await supabase.from("applications").update({ admin_notes: str(form, "admin_notes") || null }).eq("id", id);
  return error ? fail() : done("Notes saved.");
}

/** Assign an approved applicant to a cohort (Flow Guide, section 15, step 8). */
export async function enrolApplicant(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const id = uuid(form, "id");
  const cohort_id = uuid(form, "cohort_id");
  if (!id || !cohort_id) return fail("Choose a cohort.");

  const { data: app } = await supabase.from("applications").select("email, user_id, programme_slug").eq("id", id).maybeSingle();
  if (!app) return fail("Application not found.");
  const { data: cohort } = await supabase.from("cohorts")
    .select("id, programmes!inner(slug)").eq("id", cohort_id)
    .eq("programmes.slug", app.programme_slug).maybeSingle();
  if (!cohort) return fail("Choose a cohort for the applied programme.");
  let studentId = app.user_id as string | null;
  if (!studentId) {
    const { data: p } = await supabase.from("profiles").select("id").ilike("email", app.email).maybeSingle();
    studentId = p?.id ?? null;
  }
  if (!studentId) return fail(`No account uses ${app.email} yet. Ask the applicant to sign up with that email, then enrol them.`);

  const { error } = await supabase.from("enrolments").upsert({ student_id: studentId, cohort_id }, { onConflict: "student_id,cohort_id", ignoreDuplicates: true });
  if (error) return fail();
  const { error: statusError } = await supabase.from("applications").update({ status: "enrolled", cohort_id, user_id: studentId }).eq("id", id);
  if (statusError) return fail("Cohort assigned, but the application status could not be updated. Retry enrolment.");
  return done("Enrolled. The student can now see the cohort in their dashboard.");
}

// ── Students & roles ────────────────────────────────────────────
export async function setRole(form: FormData) {
  const { viewer, supabase } = await db();
  const id = uuid(form, "id");
  const role = str(form, "role") as (typeof ROLES)[number];
  if (!id || !ROLES.includes(role) || id === viewer.id) return;
  await supabase.from("profiles").update({ role }).eq("id", id);
  refresh();
}

export async function setRoleByEmail(form: FormData): Promise<FormState> {
  const { viewer, supabase } = await db();
  const email = str(form, "email", 200).toLowerCase();
  const role = str(form, "role") as (typeof ROLES)[number];
  if (!ROLES.includes(role)) return fail("Choose a role.");
  const { data: p } = await supabase.from("profiles").select("id, full_name").ilike("email", email).maybeSingle();
  if (!p) return fail(`No account uses ${email}. They need to sign up first.`);
  if (p.id === viewer.id) return fail("You can't change your own role.");
  const { error } = await supabase.from("profiles").update({ role }).eq("id", p.id);
  return error ? fail() : done(`${p.full_name || email} is now ${role === "admin" ? "an" : "a"} ${role}.`);
}

export async function enrolStudent(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const student_id = uuid(form, "student_id");
  const cohort_id = uuid(form, "cohort_id");
  if (!student_id || !cohort_id) return fail("Choose a cohort.");
  const { error } = await supabase.from("enrolments").upsert({ student_id, cohort_id }, { onConflict: "student_id,cohort_id", ignoreDuplicates: true });
  return error ? fail() : done("Enrolled.");
}

export async function removeEnrolment(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  if (id) await supabase.from("enrolments").delete().eq("id", id);
  refresh();
}

export async function setMentor(form: FormData) {
  const { supabase } = await db();
  const student_id = uuid(form, "student_id");
  const mentor_id = uuid(form, "mentor_id");
  if (!student_id) return;
  if (mentor_id) await supabase.from("mentor_assignments").upsert({ student_id, mentor_id, assigned_at: new Date().toISOString() });
  else await supabase.from("mentor_assignments").delete().eq("student_id", student_id);
  // Route the student's open requests to the new mentor
  await supabase.from("mentorship_requests").update({ mentor_id }).eq("student_id", student_id).in("status", ["open", "scheduled"]);
  refresh();
}

export async function toggleCareerRecord(form: FormData) {
  const { viewer, supabase } = await db();
  const student_id = uuid(form, "student_id");
  const item = str(form, "item");
  if (!student_id || !["cv", "linkedin", "mock_interview"].includes(item)) return;
  if (form.get("done") === "1") await supabase.from("career_records").delete().eq("student_id", student_id).eq("item", item);
  else await supabase.from("career_records").upsert({ student_id, item, verified_by: viewer.id, verified_at: new Date().toISOString() });
  refresh();
}

export async function setPortfolioApproval(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  if (!id) return;
  await supabase.from("profiles").update({ portfolio_approved: form.get("approved") === "1" }).eq("id", id);
  refresh();
}

// ── Programmes & cohorts ────────────────────────────────────────
export async function saveProgramme(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const id = uuid(form, "id");
  const slug = str(form, "slug", 80).toLowerCase();
  const title = str(form, "title", 160);
  const fee = num(form, "fee_amount");
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) return fail("The URL slug uses lowercase letters, numbers and hyphens.");
  if (title.length < 3) return fail("Add a title.");
  if (Number.isNaN(fee) || (fee != null && fee < 0)) return fail("Enter the fee as a number, e.g. 250000.");

  const row = {
    slug, title,
    tagline: str(form, "tagline", 200) || null,
    summary: str(form, "summary", 2000) || null,
    level: str(form, "level", 80) || null,
    duration: str(form, "duration", 80) || null,
    format: str(form, "format", 80) || "100% online",
    fee_amount: fee,
    fee_currency: str(form, "fee_currency", 3).toUpperCase() || "NGN",
    is_published: bool(form, "is_published"),
    sort_order: Number(num(form, "sort_order") ?? 0) || 0,
  };
  const { data, error } = id
    ? await supabase.from("programmes").update(row).eq("id", id).select("id").single()
    : await supabase.from("programmes").insert(row).select("id").single();
  if (error) return fail(error.code === "23505" ? "Another programme already uses that slug." : undefined);
  updateTag(`programme:${slug}`);
  if (!id) redirect(`/admin/programmes/${data.id}`);
  return done();
}

export async function saveCohort(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const id = uuid(form, "id");
  const programme_id = uuid(form, "programme_id");
  const name = str(form, "name", 80);
  const starts_on = str(form, "starts_on", 10) || null;
  const ends_on = str(form, "ends_on", 10) || null;
  if (!programme_id) return fail("Choose a programme.");
  if (name.length < 2) return fail("Name the cohort, e.g. Cohort 2.");
  if (starts_on && ends_on && ends_on < starts_on) return fail("The end date is before the start date.");

  const row = { programme_id, name, starts_on, ends_on, format: str(form, "format", 80) || "100% online", enrolment_open: bool(form, "enrolment_open") };
  const { error } = id ? await supabase.from("cohorts").update(row).eq("id", id) : await supabase.from("cohorts").insert(row);
  if (error) return fail();
  const { data: p } = await supabase.from("programmes").select("slug").eq("id", programme_id).maybeSingle();
  if (p) updateTag(`programme:${p.slug}`);
  return done(id ? "Cohort saved." : "Cohort created.");
}

export async function deleteCohort(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  if (!id) return;
  const { data: c } = await supabase.from("cohorts").select("programme_id, programmes(slug)").eq("id", id).maybeSingle();
  await supabase.from("cohorts").delete().eq("id", id);
  const slug = one(c?.programmes as One<{ slug: string }>)?.slug;
  if (slug) updateTag(`programme:${slug}`);
  if (c) redirect(`/admin/programmes/${c.programme_id}`);
}

export async function addCohortInstructor(form: FormData) {
  const { supabase } = await db();
  const cohort_id = uuid(form, "cohort_id");
  const instructor_id = uuid(form, "instructor_id");
  if (cohort_id && instructor_id) await supabase.from("cohort_instructors").upsert({ cohort_id, instructor_id }, { ignoreDuplicates: true });
  refresh();
}

export async function removeCohortInstructor(form: FormData) {
  const { supabase } = await db();
  const cohort_id = uuid(form, "cohort_id");
  const instructor_id = uuid(form, "instructor_id");
  if (cohort_id && instructor_id) await supabase.from("cohort_instructors").delete().eq("cohort_id", cohort_id).eq("instructor_id", instructor_id);
  refresh();
}

// ── Courses, modules & lessons ──────────────────────────────────
export async function saveModule(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const id = uuid(form, "id");
  const programme_id = uuid(form, "programme_id");
  const stage = Number(str(form, "stage"));
  const title = str(form, "title", 160);
  if (!programme_id) return fail("Choose a programme.");
  if (!pathway.some((p) => p.stage === stage)) return fail("Choose a pathway stage.");
  if (title.length < 2) return fail("Name the module.");
  const row = { programme_id, stage, title, sort_order: Number(num(form, "sort_order") ?? 0) || 0 };
  const { error } = id ? await supabase.from("modules").update(row).eq("id", id) : await supabase.from("modules").insert(row);
  return error ? fail() : done(id ? "Module saved." : "Module added.");
}

export async function deleteModule(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  if (id) await supabase.from("modules").delete().eq("id", id);
  refresh();
}

export async function saveLesson(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const id = uuid(form, "id");
  const module_id = uuid(form, "module_id");
  const title = str(form, "title", 200);
  const links = { video_url: url(form, "video_url"), dataset_url: url(form, "dataset_url"), resource_url: url(form, "resource_url") };
  const duration = num(form, "duration_min");
  if (!module_id) return fail("Choose a module.");
  if (title.length < 2) return fail("Give the lesson a title.");
  if (Object.values(links).includes(undefined)) return fail("Links must start with http:// or https://.");
  if (Number.isNaN(duration)) return fail("Duration must be a number of minutes.");

  const row = {
    module_id, title, ...links,
    body: str(form, "body", 50000) || null,
    exercise: str(form, "exercise", 5000) || null,
    duration_min: duration,
    sort_order: Number(num(form, "sort_order") ?? 0) || 0,
    is_published: bool(form, "is_published"),
  };
  const { data, error } = id
    ? await supabase.from("lessons").update(row).eq("id", id).select("id").single()
    : await supabase.from("lessons").insert(row).select("id").single();
  if (error) return fail();
  if (!id) redirect(`/admin/courses/lessons/${data.id}?created=1`);
  return done("Lesson saved.");
}

export async function setLessonPublished(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  if (id) await supabase.from("lessons").update({ is_published: form.get("publish") === "1" }).eq("id", id);
  refresh();
}

export async function deleteLesson(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  const back = str(form, "back", 200);
  if (id) await supabase.from("lessons").delete().eq("id", id);
  if (back.startsWith("/admin/")) redirect(back);
  refresh();
}

// ── Live classes ────────────────────────────────────────────────
export async function saveClass(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const id = uuid(form, "id");
  const cohort_id = uuid(form, "cohort_id");
  const title = str(form, "title", 200);
  const starts_at = fromLocalInput(str(form, "starts_at", 20));
  const duration = num(form, "duration_min");
  const links = { meeting_url: url(form, "meeting_url"), recording_url: url(form, "recording_url"), resources_url: url(form, "resources_url") };
  if (!cohort_id) return fail("Choose a cohort.");
  if (title.length < 2) return fail("Give the class a title.");
  if (!starts_at) return fail("Choose a start date and time.");
  if (Number.isNaN(duration) || (duration != null && (duration < 5 || duration > 600))) return fail("Duration must be between 5 and 600 minutes.");
  if (Object.values(links).includes(undefined)) return fail("Links must start with http:// or https://.");

  const row = { cohort_id, title, starts_at, duration_min: duration ?? 60, ...links, instructor_id: uuid(form, "instructor_id"), notes: str(form, "notes", 1000) || null };
  const { error } = id ? await supabase.from("live_classes").update(row).eq("id", id) : await supabase.from("live_classes").insert(row);
  return error ? fail() : done(id ? "Class saved." : "Class scheduled. The cohort has been notified.");
}

export async function deleteClass(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  if (id) await supabase.from("live_classes").delete().eq("id", id);
  refresh();
}

// ── Mentorship ──────────────────────────────────────────────────
export async function respondMentorship(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const id = uuid(form, "id");
  const status = str(form, "status");
  const meeting_url = url(form, "meeting_url");
  if (!id || !["open", "scheduled", "answered", "closed"].includes(status)) return fail();
  if (meeting_url === undefined) return fail("The meeting link must start with http:// or https://.");
  const scheduled_at = fromLocalInput(str(form, "scheduled_at", 20));
  if (status === "scheduled" && !scheduled_at) return fail("Pick the session date and time.");

  const { data: req, error } = await supabase
    .from("mentorship_requests")
    .update({ status, response: str(form, "response", 5000) || null, scheduled_at, meeting_url })
    .eq("id", id)
    .select("student_id, subject")
    .single();
  if (error) return fail();
  await supabase.from("notifications").insert({
    user_id: req.student_id,
    title: status === "scheduled" ? `Mentor session booked: ${req.subject}` : `Mentor replied: ${req.subject}`,
    link: "/dashboard/mentorship",
  });
  return done("Sent to the student.");
}

// ── Assignments & grading ───────────────────────────────────────
export async function saveAssignment(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const id = uuid(form, "id");
  const cohort_id = uuid(form, "cohort_id");
  const title = str(form, "title", 200);
  const dataset_url = url(form, "dataset_url");
  const dueRaw = str(form, "due_at", 20);
  const due_at = fromLocalInput(dueRaw);
  if (!cohort_id) return fail("Choose a cohort.");
  if (title.length < 3) return fail("Give the assignment a title.");
  if (dataset_url === undefined) return fail("The dataset link must start with http:// or https://.");
  if (dueRaw && !due_at) return fail("The due date isn't valid.");

  const row = { cohort_id, title, instructions: str(form, "instructions", 20000) || null, dataset_url, due_at };
  const { data, error } = id
    ? await supabase.from("assignments").update(row).eq("id", id).select("id").single()
    : await supabase.from("assignments").insert(row).select("id").single();
  if (error) return fail();
  if (!id) redirect(`/admin/assignments/${data.id}`);
  return done("Assignment saved.");
}

export async function deleteAssignment(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  if (id) await supabase.from("assignments").delete().eq("id", id);
  redirect("/admin/assignments");
}

export async function gradeSubmission(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const id = uuid(form, "id");
  const status = str(form, "status");
  const grade = num(form, "grade");
  if (!id || !["graded", "approved", "revision_requested"].includes(status)) return fail("Choose an outcome.");
  if (Number.isNaN(grade) || (grade != null && (grade < 0 || grade > 100))) return fail("Grade must be between 0 and 100.");
  const { error } = await supabase.from("submissions").update({ status, grade, feedback: str(form, "feedback", 10000) || null }).eq("id", id);
  return error ? fail() : done("Feedback sent to the student.");
}

// ── Assessments ─────────────────────────────────────────────────
export async function saveQuestion(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const id = uuid(form, "id");
  const area = str(form, "area", 80);
  const prompt = str(form, "prompt", 1000);
  const options = str(form, "options", 3000).split("\n").map((o) => o.trim()).filter(Boolean);
  const answer = Number(str(form, "answer")) - 1;
  if (!area) return fail("Choose a skill area.");
  if (prompt.length < 5) return fail("Write the question.");
  if (options.length < 2 || options.length > 6) return fail("Give between 2 and 6 options, one per line.");
  if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) return fail(`The correct option must be a number from 1 to ${options.length}.`);
  const row = { area, prompt, options, answer, sort_order: Number(num(form, "sort_order") ?? 0) || 0, is_active: bool(form, "is_active") };
  const { error } = id ? await supabase.from("assessment_questions").update(row).eq("id", id) : await supabase.from("assessment_questions").insert(row);
  return error ? fail() : done(id ? "Question saved." : "Question added.");
}

export async function setQuestionActive(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  if (id) await supabase.from("assessment_questions").update({ is_active: form.get("active") === "1" }).eq("id", id);
  refresh();
}

export async function deleteQuestion(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  if (id) await supabase.from("assessment_questions").delete().eq("id", id);
  refresh();
}

// ── Projects ────────────────────────────────────────────────────
export async function reviewProject(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const id = uuid(form, "id");
  const status = str(form, "status");
  const feedback = str(form, "feedback", 10000);
  if (!id || !["approved", "revision_requested"].includes(status)) return fail("Choose an outcome.");
  if (status === "revision_requested" && feedback.length < 5) return fail("Tell the student what to change.");
  const { error } = await supabase.from("portfolio_projects").update({ status, feedback: feedback || null }).eq("id", id);
  return error ? fail() : done(status === "approved" ? "Approved. It now appears as verified in their portfolio." : "Revision requested.");
}

// ── Certificates ────────────────────────────────────────────────
export async function issueCertificate(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const enrolment_id = uuid(form, "enrolment_id");
  if (!enrolment_id) return fail("Choose a student.");
  const { data: e } = await supabase
    .from("enrolments")
    .select("student_id, student:profiles(full_name, email), cohort:cohorts(programme:programmes(id, title))")
    .eq("id", enrolment_id)
    .maybeSingle();
  type P = { full_name: string | null; email: string | null };
  type C = { programme: { id: string; title: string } | { id: string; title: string }[] | null };
  const student = (Array.isArray(e?.student) ? e?.student[0] : e?.student) as P | undefined;
  const cohort = (Array.isArray(e?.cohort) ? e?.cohort[0] : e?.cohort) as C | undefined;
  const programme = Array.isArray(cohort?.programme) ? cohort?.programme[0] : cohort?.programme;
  if (!e || !programme) return fail("Enrolment not found.");

  const { data: existing } = await supabase.from("certificates").select("code").eq("student_id", e.student_id).eq("programme_id", programme.id).eq("revoked", false).maybeSingle();
  if (existing) return fail(`This student already holds certificate ${existing.code} for this programme.`);

  const name = str(form, "student_name", 160) || student?.full_name || student?.email || "Student";
  const { data, error } = await supabase
    .from("certificates")
    .insert({ student_id: e.student_id, programme_id: programme.id, student_name: name, programme_title: programme.title, issued_on: str(form, "issued_on", 10) || undefined })
    .select("code")
    .single();
  return error ? fail() : done(`Certificate ${data.code} issued. The student has been notified.`);
}

export async function setCertificateRevoked(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  if (id) await supabase.from("certificates").update({ revoked: form.get("revoked") === "1" }).eq("id", id);
  refresh();
}

// ── Payments ────────────────────────────────────────────────────
export async function savePayment(form: FormData): Promise<FormState> {
  const { viewer, supabase } = await db();
  const id = uuid(form, "id");
  const amount = num(form, "amount");
  const status = str(form, "status") || "pending";
  const payer_name = str(form, "payer_name", 160);
  const paidRaw = str(form, "paid_at", 20);
  if (payer_name.length < 2) return fail("Add the payer's name.");
  if (amount == null || Number.isNaN(amount) || amount < 0) return fail("Enter the amount as a number.");
  if (!["pending", "paid", "failed", "refunded"].includes(status)) return fail();

  const row = {
    student_id: uuid(form, "student_id"),
    application_id: uuid(form, "application_id"),
    payer_name,
    payer_email: str(form, "payer_email", 200).toLowerCase() || null,
    amount,
    currency: str(form, "currency", 3).toUpperCase() || "NGN",
    method: str(form, "method", 60) || null,
    reference: str(form, "reference", 120) || null,
    status,
    paid_at: status === "paid" ? fromLocalInput(paidRaw) ?? new Date().toISOString() : null,
    note: str(form, "note", 1000) || null,
    recorded_by: viewer.id,
  };
  const { error } = id ? await supabase.from("payments").update(row).eq("id", id) : await supabase.from("payments").insert(row);
  if (error) return fail();
  // A confirmed fee moves an "awaiting payment" application back to approved, ready to enrol
  if (status === "paid" && row.application_id) {
    await supabase.from("applications").update({ status: "approved" }).eq("id", row.application_id).eq("status", "awaiting_payment");
  }
  return done(id ? "Payment updated." : "Payment recorded.");
}

export async function setPaymentStatus(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  const status = str(form, "status");
  if (!id || !["pending", "paid", "failed", "refunded"].includes(status)) return;
  const { data } = await supabase
    .from("payments")
    .update({ status, paid_at: status === "paid" ? new Date().toISOString() : null })
    .eq("id", id)
    .select("application_id")
    .single();
  if (status === "paid" && data?.application_id) {
    await supabase.from("applications").update({ status: "approved" }).eq("id", data.application_id).eq("status", "awaiting_payment");
  }
  refresh();
}

// ── Notifications ───────────────────────────────────────────────
export async function sendAnnouncement(form: FormData): Promise<FormState> {
  const { viewer, supabase } = await db();
  const audience = str(form, "audience", 60);
  const title = str(form, "title", 200);
  const link = str(form, "link", 300);
  if (title.length < 3) return fail("Add a title.");
  if (link && !link.startsWith("/") && !isHttpUrl(link)) return fail("Links must be a page path like /dashboard/live-classes or a full URL.");

  const row: Record<string, unknown> = { title, body: str(form, "body", 5000) || null, link: link || null, sender_id: viewer.id };
  if (audience.startsWith("cohort:")) row.cohort_id = audience.slice(7);
  else if (audience.startsWith("user:")) row.user_id = audience.slice(5);
  else if (audience !== "all") return fail("Choose who should receive it.");
  if ((row.cohort_id && !/^[0-9a-f-]{36}$/.test(String(row.cohort_id))) || (row.user_id && !/^[0-9a-f-]{36}$/.test(String(row.user_id)))) return fail();

  const { error } = await supabase.from("notifications").insert(row);
  return error ? fail() : done("Announcement sent.");
}

export async function deleteNotification(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  if (id) await supabase.from("notifications").delete().eq("id", id);
  refresh();
}

// ── Blog ────────────────────────────────────────────────────────
export async function savePost(form: FormData): Promise<FormState> {
  const { viewer, supabase } = await db();
  const id = uuid(form, "id");
  const title = str(form, "title", 200);
  const slug = (str(form, "slug", 100) || title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);
  const cover_url = url(form, "cover_url");
  const publish = bool(form, "is_published");
  const read = num(form, "read_minutes");
  if (title.length < 3) return fail("Add a title.");
  if (slug.length < 3) return fail("Add a URL slug.");
  if (cover_url === undefined) return fail("The cover image link must start with http:// or https://.");
  if (Number.isNaN(read)) return fail("Reading time must be a number of minutes.");

  let published_at: string | null = null;
  if (publish) {
    const { data: prev } = id ? await supabase.from("posts").select("published_at").eq("id", id).maybeSingle() : { data: null };
    published_at = prev?.published_at ?? new Date().toISOString();
  }
  const row = {
    title, slug, cover_url,
    excerpt: str(form, "excerpt", 400) || null,
    body: str(form, "body", 100000) || null,
    tag: str(form, "tag", 40) || null,
    read_minutes: read,
    is_published: publish,
    published_at,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = id
    ? await supabase.from("posts").update(row).eq("id", id).select("id").single()
    : await supabase.from("posts").insert({ ...row, author_id: viewer.id }).select("id").single();
  if (error) return fail(error.code === "23505" ? "Another post already uses that slug." : undefined);
  updateTag("posts");
  if (!id) redirect(`/admin/blog/${data.id}`);
  return done(publish ? "Saved and published." : "Draft saved.");
}

export async function deletePost(form: FormData) {
  const { supabase } = await db();
  const id = uuid(form, "id");
  if (id) await supabase.from("posts").delete().eq("id", id);
  updateTag("posts");
  redirect("/admin/blog");
}

// ── Settings ────────────────────────────────────────────────────
export async function saveSettings(form: FormData): Promise<FormState> {
  const { supabase } = await db();
  const ints = ["assessment_pass_mark", "assessment_beginner_below", "assessment_advanced_from", "required_projects", "attendance_required_pct"] as const;
  const values: Record<string, unknown> = {};
  for (const k of ints) {
    const n = num(form, k);
    if (n == null || Number.isNaN(n) || n < 0 || n > 100 || !Number.isInteger(n)) return fail("Numbers must be whole numbers between 0 and 100.");
    values[k] = n;
  }
  if ((values.assessment_beginner_below as number) > (values.assessment_advanced_from as number)) return fail("The Beginner threshold must be below the Advanced threshold.");
  const whatsapp = str(form, "whatsapp_link", 300);
  if (whatsapp && !isHttpUrl(whatsapp)) return fail("The WhatsApp link must start with https://.");
  values.meeting_platform = str(form, "meeting_platform", 60) || "Google Meet";
  values.payments_enabled = bool(form, "payments_enabled");
  values.bank_details = str(form, "bank_details", 1000);
  values.whatsapp_link = whatsapp;
  values.support_email = str(form, "support_email", 200);

  const rows = Object.entries(values).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }));
  const { error } = await supabase.from("settings").upsert(rows);
  return error ? fail() : done("Settings saved.");
}
