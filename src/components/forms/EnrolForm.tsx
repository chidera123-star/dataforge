"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { submitApplication } from "@/app/actions/public";
import type { FormState } from "@/app/actions/types";
import { Field, FormError, SubmitButton } from "@/components/ui/FormBits";
import { programmes, skillLevels } from "@/lib/content";

export function EnrolForm() {
  const params = useSearchParams();
  const preselected = params.get("programme") ?? "data-analytics-professional";
  const [state, action] = useActionState<FormState, FormData>(submitApplication, {});
  const f = state.fields ?? {};

  if (state.ok) {
    return (
      <div className="card animate-fade-up p-10 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-teal" />
        <h2 className="mt-5 font-display text-[26px] font-semibold tracking-[-0.03em] text-navy">Application received</h2>
        <p className="mx-auto mt-3 max-w-[360px] text-[13.5px] leading-relaxed text-slate">
          Thank you. We&apos;ll email <span className="font-medium text-navy">{state.message}</span> each time your application
          status changes, starting with a confirmation.
        </p>
        <div className="mt-8 flex justify-center gap-2">
          <Link href="/signup" className="btn btn-dark">Create your account</Link>
          <Link href="/learning-pathway" className="btn btn-outline">Explore the pathway</Link>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="card space-y-5 p-7 sm:p-9" noValidate>
      <div>
        <label htmlFor="programme" className="field-label">Programme<span className="text-orange-600"> *</span></label>
        <select id="programme" name="programme" defaultValue={f.programme ?? preselected} className="field" required>
          {programmes.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
        </select>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" name="full_name" required autoComplete="name" defaultValue={f.full_name} placeholder="Ada Okafor" />
        <Field label="Phone number" name="phone" type="tel" required autoComplete="tel" defaultValue={f.phone} placeholder="+234 800 000 0000" />
      </div>
      <Field label="Email address" name="email" type="email" required autoComplete="email" defaultValue={f.email} placeholder="you@example.com" />
      <Field label="Educational background" name="education" defaultValue={f.education} placeholder="e.g. BSc Economics, secondary school, self-taught" />
      <div>
        <label htmlFor="skill_level" className="field-label">Current technical skill level</label>
        <select id="skill_level" name="skill_level" defaultValue={f.skill_level ?? skillLevels[0]} className="field">
          {skillLevels.map((s) => <option key={s}>{s}</option>)}
        </select>
        <p className="mt-1.5 text-[11px] text-muted">There are no wrong answers. This only helps us place you.</p>
      </div>
      <div>
        <label htmlFor="reason" className="field-label">Why do you want to join?</label>
        <textarea id="reason" name="reason" rows={4} defaultValue={f.reason} className="field" placeholder="Tell us a little about your goals." />
      </div>
      <FormError message={state.error} />
      <SubmitButton>Submit application</SubmitButton>
      <p className="text-center text-[11px] text-muted">
        By applying you agree to our <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>.
      </p>
    </form>
  );
}
