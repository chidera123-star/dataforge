"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { submitContact } from "@/app/actions/public";
import type { FormState } from "@/app/actions/types";
import { Field, FormError, SubmitButton } from "@/components/ui/FormBits";

export function ContactForm() {
  const params = useSearchParams();
  const [state, action] = useActionState<FormState, FormData>(submitContact, {});
  const f = state.fields ?? {};

  if (state.ok) {
    return (
      <div className="card animate-fade-up p-10 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-teal" />
        <h2 className="mt-5 font-display text-[24px] font-semibold tracking-[-0.03em] text-navy">Message sent</h2>
        <p className="mt-2 text-[13.5px] text-slate">We usually reply within one working day.</p>
      </div>
    );
  }

  return (
    <form action={action} className="card space-y-5 p-7 sm:p-9" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" name="name" required autoComplete="name" defaultValue={f.name} />
        <Field label="Email" name="email" type="email" required autoComplete="email" defaultValue={f.email} />
      </div>
      <Field label="Subject" name="subject" defaultValue={f.subject ?? params.get("subject") ?? ""} />
      <div>
        <label htmlFor="message" className="field-label">Message<span className="text-orange-600"> *</span></label>
        <textarea id="message" name="message" rows={6} required defaultValue={f.message} className="field" />
      </div>
      <FormError message={state.error} />
      <SubmitButton className="btn btn-dark btn-lg w-full">Send message</SubmitButton>
    </form>
  );
}
