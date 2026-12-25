"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "./types";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const NOT_CONNECTED = "Authentication isn't connected yet. Add your Supabase keys to .env.local.";

async function origin() {
  const h = await headers();
  return process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

/** Only allow same-site relative redirects. */
function safeNext(next: string) {
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = safeNext(str(form, "next"));
  if (!email || !password) return { error: "Enter your email and password.", fields: { email } };
  if (!isSupabaseConfigured) return { error: NOT_CONNECTED, fields: { email } };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return {
      error: error.message.includes("Email not confirmed")
        ? "Please verify your email first. Check your inbox for the link."
        : "That email and password don't match.",
      fields: { email },
    };
  }
  redirect(next);
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const full_name = str(form, "full_name");
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const fields = { full_name, email };
  if (full_name.length < 2) return { error: "Please enter your full name.", fields };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Please enter a valid email address.", fields };
  if (password.length < 8) return { error: "Use at least 8 characters for your password.", fields };
  if (!isSupabaseConfigured) return { error: NOT_CONNECTED, fields };

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name }, emailRedirectTo: `${await origin()}/auth/callback?next=/dashboard` },
  });
  if (error) return { error: error.message, fields };
  return { ok: true, message: email };
}

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, "email").toLowerCase();
  if (!email) return { error: "Enter your email address." };
  if (!isSupabaseConfigured) return { error: NOT_CONNECTED, fields: { email } };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origin()}/auth/callback?next=/reset-password`,
  });
  // Same response whether or not the account exists
  return { ok: true, message: email };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (password !== confirm) return { error: "The passwords don't match." };
  if (!isSupabaseConfigured) return { error: NOT_CONNECTED };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Your reset link has expired. Request a new one." };
  redirect("/dashboard");
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

export async function adminSignIn(_: FormState, form: FormData): Promise<FormState> {
  const username = str(form, "username");
  const password = String(form.get("password") ?? "");
  const alias = process.env.ADMIN_USERNAME?.trim().toLowerCase();
  const email = alias && username.toLowerCase() === alias
    ? process.env.ADMIN_EMAIL
    : username.includes("@") ? username : undefined;
  const denied = { error: "Check your administrator credentials and try again.", fields: { username } };
  if (!isSupabaseConfigured || !email || !password) return denied;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return denied;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  if (profile?.role !== "admin") {
    await supabase.auth.signOut({ scope: "local" });
    return denied;
  }
  const next = str(form, "next");
  redirect(/^\/admin(?:\/[a-zA-Z0-9_-]+)*$/.test(next) ? next : "/admin");
}
