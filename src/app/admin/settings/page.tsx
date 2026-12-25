import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { saveSettings } from "@/app/actions/admin";
import { ActionForm, ActionSubmit } from "@/components/app/forms";
import { Page, PageHeader, Panel, Skeleton } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsAdminPage() {
  return (
    <Page narrow>
      <PageHeader
        eyebrow="Admin"
        title="Platform settings"
        desc="Rules used across the platform. Changes take effect immediately."
        action={<Link href="/dashboard/settings" className="btn btn-outline">My account</Link>}
      />
      <Suspense fallback={<Skeleton h={720} />}>
        <SettingsForm />
      </Suspense>
    </Page>
  );
}

function NumberField({ name, label, value, hint }: { name: string; label: string; value: number; hint?: string }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <input name={name} type="number" min={0} max={100} step={1} required defaultValue={value} className="field" />
      {hint && <span className="mt-1.5 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

async function SettingsForm() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <ActionForm action={saveSettings} className="space-y-6">
      <Panel title="Live classes">
        <label className="block">
          <span className="field-label">Meeting platform</span>
          <select name="meeting_platform" defaultValue={s.meeting_platform} className="field">
            {["Google Meet", "Zoom", "Microsoft Teams"].map((m) => <option key={m}>{m}</option>)}
          </select>
          <span className="mt-1.5 block text-[11px] text-muted">Shown to students on their timetable. Paste the meeting link on each class.</span>
        </label>
      </Panel>
      <Panel title="Skills assessment scoring">
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField name="assessment_beginner_below" label="Beginner below" value={s.assessment_beginner_below} hint="Scores under this are Beginner" />
          <NumberField name="assessment_advanced_from" label="Advanced from" value={s.assessment_advanced_from} hint="Scores from this are Advanced" />
          <NumberField name="assessment_pass_mark" label="Pass mark" value={s.assessment_pass_mark} hint="For career readiness and certificates" />
        </div>
      </Panel>
      <Panel title="Completion and career readiness">
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField name="required_projects" label="Approved projects required" value={s.required_projects} />
          <NumberField name="attendance_required_pct" label="Attendance required (%)" value={s.attendance_required_pct} />
        </div>
      </Panel>
      <Panel title="Payments">
        <label className="flex items-center gap-2.5 text-[12.5px] text-ink">
          <input type="checkbox" name="payments_enabled" defaultChecked={s.payments_enabled} className="h-4 w-4 accent-[#0B1F3A]" /> Track payments and show revenue on the overview
        </label>
        <label className="mt-4 block">
          <span className="field-label">Bank details for applicants</span>
          <textarea name="bank_details" rows={3} defaultValue={s.bank_details} placeholder="Bank, account name, account number" className="field" />
        </label>
      </Panel>
      <Panel title="Communication">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="field-label">Support email</span><input name="support_email" type="email" defaultValue={s.support_email} className="field" /></label>
          <label className="block"><span className="field-label">WhatsApp community link</span><input name="whatsapp_link" type="url" defaultValue={s.whatsapp_link} placeholder="https://chat.whatsapp.com/…" className="field" /></label>
        </div>
      </Panel>
      <div className="sticky bottom-4 flex justify-end rounded-2xl border border-line bg-white/95 p-4 backdrop-blur">
        <ActionSubmit className="btn btn-primary">Save settings</ActionSubmit>
      </div>
    </ActionForm>
  );
}
