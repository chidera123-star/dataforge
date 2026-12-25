"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { adminSignIn } from "@/app/actions/auth";
import { Field, FormError, SubmitButton } from "@/components/ui/FormBits";

export function AdminLoginForm() {
  const [state, action] = useActionState(adminSignIn, {});
  const [visible, setVisible] = useState(false);
  const params = useSearchParams();
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={params.get("next") ?? "/admin"} />
      <Field label="Username or admin email" name="username" autoComplete="username" defaultValue={state.fields?.username} required />
      <div>
        <label className="field-label" htmlFor="password">Password</label>
        <div className="relative">
          <input className="field pr-12!" type={visible ? "text" : "password"} id="password" name="password" autoComplete="current-password" required />
          <button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate hover:text-navy">
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>
      <FormError message={state.error} />
      <SubmitButton>Sign in <ArrowRight size={16} /></SubmitButton>
    </form>
  );
}
