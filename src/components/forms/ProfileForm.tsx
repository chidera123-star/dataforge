"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { updateProfile } from "@/app/actions/portal";
import type { FormState } from "@/app/actions/types";
import { Field, FormError, SubmitButton } from "@/components/ui/FormBits";

type Props = { fullName: string; email: string; phone: string | null; headline: string | null; username: string | null; discoverable: boolean };

export function ProfileForm(p: Props) {
  const [state, action] = useActionState<FormState, FormData>(updateProfile, {});
  return (
    <form action={action} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" name="full_name" defaultValue={p.fullName} required autoComplete="name" />
        <div>
          <label className="field-label">Email</label>
          <input value={p.email} disabled className="field !bg-mist text-muted" />
        </div>
        <Field label="Phone" name="phone" type="tel" defaultValue={p.phone ?? ""} autoComplete="tel" />
        <Field label="Portfolio username" name="username" defaultValue={p.username ?? ""} hint="dataforge.com/portfolio/your-username" />
      </div>
      <Field label="Professional headline" name="headline" defaultValue={p.headline ?? ""} placeholder="Aspiring data analyst · Excel, SQL, Power BI" />
      <label className="flex items-start gap-3 rounded-xl border border-line p-4">
        <input type="checkbox" name="discoverable" defaultChecked={p.discoverable} className="mt-0.5 h-4 w-4 accent-[#0E9AA7]" />
        <span>
          <span className="block text-[13px] font-medium text-navy">Let employers discover me</span>
          <span className="block text-[12px] text-slate">Employers can find your public profile and verified projects, and contact you.</span>
        </span>
      </label>
      <FormError message={state.error} />
      <div className="flex items-center gap-3">
        <SubmitButton className="btn btn-teal">Save changes</SubmitButton>
        {state.ok && <span className="flex items-center gap-1.5 text-[12.5px] text-success"><CheckCircle2 className="h-4 w-4" /> Saved</span>}
      </div>
    </form>
  );
}
