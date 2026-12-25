"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { getProject } from "@/lib/content";
import { fromLocalInput, isHttpUrl } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "./types";

const str = (f: FormData, k: string, max = 4000) => String(f.get(k) ?? "").trim().slice(0, max);
const optUrl = (v: string) => (v ? (isHttpUrl(v) ? v : undefined) : null);
const ownPath = (path: string, uid: string) => !path || path.startsWith(`${uid}/`);

// ── Learning ────────────────────────────────────────────────────
export async function toggleLessonComplete(form: FormData) {
  const viewer = await getViewer();
  const lesson_id = str(form, "lesson_id");
  const supabase = await createClient();
  if (form.get("done") === "1") {
    await supabase.from("lesson_progress").delete().eq("student_id", viewer.id).eq("lesson_id", lesson_id);
  } else {
    await supabase.from("lesson_progress").upsert({ student_id: viewer.id, lesson_id });
  }
  const next = str(form, "next");
  if (next && form.get("done") !== "1") redirect(`/dashboard/learning/${next}`);
  refresh();
}

// ── Assignments ─────────────────────────────────────────────────
export async function submitAssignment(form: FormData): Promise<FormState> {
  const viewer = await getViewer();
  const assignment_id = str(form, "assignment_id");
  const file_path = str(form, "file_path", 400);
  const github = str(form, "github_url", 400);
  const notes = str(form, "notes", 2000);
  const github_url = optUrl(github);

  if (github_url === undefined) return { error: "The GitHub link must start with http:// or https://." };
  if (!file_path && !github_url) return { error: "Upload your file or add a GitHub link." };
  if (!ownPath(file_path, viewer.id)) return { error: "That file couldn't be attached. Upload it again." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("submissions")
    .upsert({ assignment_id, student_id: viewer.id, file_path: file_path || null, github_url, notes: notes || null }, { onConflict: "assignment_id,student_id" });
  if (error) return { error: "We couldn't save your submission. Please try again." };
  refresh();
  return { ok: true, message: "Submitted. Your instructor will review it." };
}

// ── Skills assessment ───────────────────────────────────────────
export async function submitAssessment(form: FormData): Promise<FormState> {
  await getViewer();
  const answers: Record<string, number> = {};
  for (const [k, v] of form.entries()) {
    if (k.startsWith("q:") && /^\d$/.test(String(v))) answers[k.slice(2)] = Number(v);
  }
  if (!Object.keys(answers).length) return { error: "Answer at least one question before submitting." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_assessment", { answers });
  if (error) return { error: "We couldn't score your assessment. Please try again." };
  redirect("/dashboard/assessments?done=1");
}

// ── Projects ────────────────────────────────────────────────────
export async function saveProject(form: FormData): Promise<FormState> {
  const viewer = await getViewer();
  const key = str(form, "project_key");
  if (!getProject(key)) return { error: "Unknown project." };
  const submit = form.get("intent") === "submit";

  const fields = {
    title: str(form, "title", 160),
    summary: str(form, "summary", 600),
    problem: str(form, "problem"),
    data_used: str(form, "data_used"),
    cleaning: str(form, "cleaning"),
    techniques: str(form, "techniques"),
    findings: str(form, "findings"),
    recommendations: str(form, "recommendations"),
  };
  const tools = str(form, "tools", 300).split(",").map((t) => t.trim()).filter(Boolean).slice(0, 12);
  const github_url = optUrl(str(form, "github_url", 400));
  const dashboard_url = optUrl(str(form, "dashboard_url", 400));
  const file_path = str(form, "file_path", 400);

  if (fields.title.length < 3) return { error: "Give your project a title." };
  if (github_url === undefined || dashboard_url === undefined) return { error: "Links must start with http:// or https://." };
  if (!ownPath(file_path, viewer.id)) return { error: "That file couldn't be attached. Upload it again." };
  if (submit) {
    const missing = (["problem", "data_used", "cleaning", "techniques", "findings", "recommendations"] as const).filter((k) => fields[k].length < 20);
    if (missing.length) return { error: "Before submitting, write at least a couple of sentences in each of the six sections." };
  }

  const row = { ...fields, tools, github_url, dashboard_url, file_path: file_path || null, status: submit ? "submitted" : "draft" };
  const supabase = await createClient();
  const { data: existing } = await supabase.from("portfolio_projects").select("id, status").eq("student_id", viewer.id).eq("project_key", key).maybeSingle();
  // Saving a draft of something already under review keeps it under review
  if (!submit && existing && existing.status !== "draft") row.status = "submitted";
  const { error } = existing
    ? await supabase.from("portfolio_projects").update(row).eq("id", existing.id)
    : await supabase.from("portfolio_projects").insert({ ...row, student_id: viewer.id, project_key: key });
  if (error) return { error: "We couldn't save your project. Please try again." };
  refresh();
  return { ok: true, message: submit ? "Submitted for instructor review." : "Draft saved." };
}

// ── Portfolio & profile ─────────────────────────────────────────
export async function updatePortfolio(form: FormData): Promise<FormState> {
  const viewer = await getViewer();
  const username = str(form, "username", 30).toLowerCase();
  const github_url = optUrl(str(form, "github_url", 300));
  const linkedin_url = optUrl(str(form, "linkedin_url", 300));
  const avatar_url = optUrl(str(form, "avatar_url", 500));
  const cv_url = optUrl(str(form, "cv_url", 500));
  if ([github_url, linkedin_url, avatar_url, cv_url].includes(undefined)) return { error: "Links must start with http:// or https://." };
  if (username && !/^[a-z0-9-]{3,30}$/.test(username)) return { error: "Usernames use 3 to 30 lowercase letters, numbers or hyphens." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      headline: str(form, "headline", 140) || null,
      bio: str(form, "bio", 1500) || null,
      skills: str(form, "skills", 400).split(",").map((s) => s.trim()).filter(Boolean).slice(0, 15),
      username: username || null,
      github_url, linkedin_url, avatar_url, cv_url,
      discoverable: form.get("discoverable") === "on",
    })
    .eq("id", viewer.id);
  if (error) return { error: error.code === "23505" ? "That username is taken." : "We couldn't save your portfolio." };
  refresh();
  return { ok: true, message: "Portfolio saved." };
}

export async function updateNotificationPrefs(form: FormData): Promise<FormState> {
  const viewer = await getViewer();
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ notify_email: form.get("notify_email") === "on", notify_whatsapp: form.get("notify_whatsapp") === "on" })
    .eq("id", viewer.id);
  if (error) return { error: "We couldn't save your preferences." };
  refresh();
  return { ok: true, message: "Preferences saved." };
}

// ── Mentorship ──────────────────────────────────────────────────
export async function requestMentorship(form: FormData): Promise<FormState> {
  const viewer = await getViewer();
  const kind = form.get("kind") === "question" ? "question" : "session";
  const subject = str(form, "subject", 160);
  const message = str(form, "message", 3000);
  const preferred_at = kind === "session" ? fromLocalInput(str(form, "preferred_at")) : null;
  if (subject.length < 3) return { error: "Add a short subject." };
  if (kind === "question" && message.length < 10) return { error: "Describe your question in a sentence or two." };

  const supabase = await createClient();
  const { error } = await supabase.from("mentorship_requests").insert({ student_id: viewer.id, kind, subject, message: message || null, preferred_at });
  if (error) return { error: "We couldn't send your request. Please try again." };
  refresh();
  return { ok: true, message: kind === "session" ? "Session requested. Your mentor will confirm a time." : "Question sent to your mentor." };
}

// ── Notifications ───────────────────────────────────────────────
export async function markNotificationsRead(form: FormData) {
  const viewer = await getViewer();
  const ids = String(form.get("ids") ?? "").split(",").filter((id) => /^[0-9a-f-]{36}$/.test(id)).slice(0, 200);
  if (!ids.length) return;
  const supabase = await createClient();
  await supabase.from("notification_reads").upsert(ids.map((notification_id) => ({ notification_id, user_id: viewer.id })));
  refresh();
}
