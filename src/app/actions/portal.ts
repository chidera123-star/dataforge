"use server";

import { refresh } from "next/cache";
import { getViewer, requireAdmin } from "@/lib/auth";
import { applicationStatuses, type ApplicationStatus } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "./types";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await getViewer();
  const full_name = str(form, "full_name");
  const phone = str(form, "phone");
  const headline = str(form, "headline");
  const username = str(form, "username").toLowerCase();
  const discoverable = form.get("discoverable") === "on";

  if (full_name.length < 2) return { error: "Please enter your full name." };
  if (username && !/^[a-z0-9-]{3,30}$/.test(username)) {
    return { error: "Usernames use 3 to 30 lowercase letters, numbers or hyphens." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name, phone: phone || null, headline: headline || null, username: username || null, discoverable })
    .eq("id", viewer.id);
  if (error) {
    return { error: error.code === "23505" ? "That username is taken." : "We couldn't save your changes." };
  }
  refresh();
  return { ok: true, message: "Saved" };
}

export async function updateApplicationStatus(form: FormData) {
  await requireAdmin();
  const id = str(form, "id");
  const status = str(form, "status") as ApplicationStatus;
  if (status === "enrolled" || !applicationStatuses.some((s) => s.key === status)) return;
  const supabase = await createClient();
  // The database trigger queues the status-change email
  await supabase.from("applications").update({ status }).eq("id", id);
  refresh();
}
