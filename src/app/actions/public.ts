"use server";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { getProgramme, skillLevels } from "@/lib/content";
import type { FormState } from "./types";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const isEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

const NOT_CONNECTED =
  "The database isn't connected yet. Add your Supabase keys to .env.local and try again.";

export async function submitApplication(_: FormState, form: FormData): Promise<FormState> {
  const fields = {
    programme: str(form, "programme"),
    full_name: str(form, "full_name"),
    email: str(form, "email").toLowerCase(),
    phone: str(form, "phone"),
    education: str(form, "education"),
    skill_level: str(form, "skill_level"),
    reason: str(form, "reason"),
  };

  if (!getProgramme(fields.programme)) return { error: "Please choose a programme.", fields };
  if (fields.full_name.length < 2) return { error: "Please enter your full name.", fields };
  if (!isEmail(fields.email)) return { error: "Please enter a valid email address.", fields };
  if (fields.phone.replace(/\D/g, "").length < 7) return { error: "Please enter a valid phone number.", fields };
  if (fields.skill_level && !skillLevels.includes(fields.skill_level)) return { error: "Please choose a skill level.", fields };
  if (fields.reason.length > 2000) return { error: "Please keep your reason under 2,000 characters.", fields };
  if (!isSupabaseConfigured) return { error: NOT_CONNECTED, fields };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  const { error } = await supabase.from("applications").insert({
    programme_slug: fields.programme,
    full_name: fields.full_name,
    email: fields.email,
    phone: fields.phone,
    education: fields.education || null,
    skill_level: fields.skill_level || null,
    reason: fields.reason || null,
    user_id: auth.user?.id ?? null,
  });

  if (error) {
    console.error("submitApplication", error);
    return { error: "We couldn't submit your application. Please try again in a moment.", fields };
  }
  return { ok: true, message: fields.email };
}

export async function submitContact(_: FormState, form: FormData): Promise<FormState> {
  const fields = {
    name: str(form, "name"),
    email: str(form, "email").toLowerCase(),
    subject: str(form, "subject"),
    message: str(form, "message"),
  };
  if (fields.name.length < 2) return { error: "Please enter your name.", fields };
  if (!isEmail(fields.email)) return { error: "Please enter a valid email address.", fields };
  if (fields.message.length < 5) return { error: "Please write a short message.", fields };
  if (fields.message.length > 5000) return { error: "Please keep your message under 5,000 characters.", fields };
  if (!isSupabaseConfigured) return { error: NOT_CONNECTED, fields };

  const supabase = await createClient();
  const { error } = await supabase.from("contact_messages").insert({
    name: fields.name,
    email: fields.email,
    subject: fields.subject || null,
    message: fields.message,
  });
  if (error) {
    console.error("submitContact", error);
    return { error: "We couldn't send your message. Please try again.", fields };
  }
  return { ok: true };
}
