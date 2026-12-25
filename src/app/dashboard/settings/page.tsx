import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProfileForm } from "@/components/forms/ProfileForm";
import { updateNotificationPrefs } from "@/app/actions/student";
import { ActionForm, ActionSubmit } from "@/components/app/forms";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-[760px] animate-fade-up">
      <p className="text-[12px] text-muted">Settings</p>
      <h1 className="mt-1 font-display text-[30px] font-semibold tracking-[-0.035em] text-navy">Account settings</h1>
      <section className="mt-8 rounded-2xl border border-line bg-white p-7">
        <h2 className="mb-6 text-[13px] font-semibold text-navy">Profile</h2>
        <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-mist" />}>
          <Profile />
        </Suspense>
      </section>
      <section className="mt-6 rounded-2xl border border-line bg-white p-7">
        <h2 className="text-[13px] font-semibold text-navy">Notification preferences</h2>
        <p className="mt-1 text-[12.5px] text-slate">In-platform notifications are always on. Choose where else you hear from us.</p>
        <Suspense fallback={<div className="mt-5 h-28 animate-pulse rounded-xl bg-mist" />}>
          <Prefs />
        </Suspense>
      </section>
      <section className="mt-6 flex items-center justify-between rounded-2xl border border-line bg-white p-7">
        <div>
          <h2 className="text-[13px] font-semibold text-navy">Password</h2>
          <p className="mt-1 text-[12.5px] text-slate">We&apos;ll email you a secure link to change it.</p>
        </div>
        <Link href="/forgot-password" className="btn btn-outline">Change password</Link>
      </section>
    </div>
  );
}

async function Profile() {
  const v = await getViewer();
  return <ProfileForm fullName={v.fullName} email={v.email} phone={v.phone} headline={v.headline} username={v.username} discoverable={v.discoverable} />;
}

async function Prefs() {
  const v = await getViewer();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("notify_email, notify_whatsapp").eq("id", v.id).maybeSingle();
  const opts = [
    { name: "notify_email", label: "Email", desc: "Application updates, grades, certificates and class reminders.", on: data?.notify_email ?? true },
    { name: "notify_whatsapp", label: "WhatsApp", desc: "Class reminders and cohort announcements.", on: data?.notify_whatsapp ?? false },
  ];
  return (
    <ActionForm action={updateNotificationPrefs} className="mt-5 space-y-3">
      {opts.map((o) => (
        <label key={o.name} className="flex items-start gap-3 rounded-xl border border-line p-4">
          <input type="checkbox" name={o.name} defaultChecked={o.on} className="mt-0.5 h-4 w-4 accent-[#0E9AA7]" />
          <span>
            <span className="block text-[13px] font-medium text-navy">{o.label}</span>
            <span className="block text-[12px] text-slate">{o.desc}</span>
          </span>
        </label>
      ))}
      <ActionSubmit>Save preferences</ActionSubmit>
    </ActionForm>
  );
}
