"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { requestPasswordReset, signIn, signUp, updatePassword } from "@/app/actions/auth";
import type { FormState } from "@/app/actions/types";
import { Field, FormError, SubmitButton } from "@/components/ui/FormBits";

function Heading({ title, sub }: { title: React.ReactNode; sub: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="display text-[36px]">{title}</h1>
      <p className="mt-3 text-[13.5px] text-slate">{sub}</p>
    </div>
  );
}

function Sent({ title, email, children }: { title: string; email?: string; children: React.ReactNode }) {
  return (
    <div className="animate-fade-up text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ice"><MailCheck className="h-5 w-5 text-teal-dark" /></span>
      <h1 className="mt-5 font-display text-[26px] font-semibold tracking-[-0.03em] text-navy">{title}</h1>
      <p className="mt-3 text-[13.5px] leading-relaxed text-slate">
        We sent a link to <span className="font-medium text-navy">{email}</span>. {children}
      </p>
      <Link href="/login" className="btn btn-outline mt-8">Back to log in</Link>
    </div>
  );
}

export function LoginForm() {
  const params = useSearchParams();
  const [state, action] = useActionState<FormState, FormData>(signIn, {});
  const linkError = params.get("error") === "link";
  return (
    <>
      <Heading title={<>Welcome <span className="accent">back.</span></>} sub="Log in to continue your learning." />
      <form action={action} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={params.get("next") ?? "/dashboard"} />
        <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={state.fields?.email} required />
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="field-label">Password</label>
            <Link href="/forgot-password" className="mb-1.5 text-[11.5px] text-teal-dark hover:underline">Forgot password?</Link>
          </div>
          <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
        </div>
        <FormError message={state.error ?? (linkError ? "That link is invalid or has expired. Please try again." : undefined)} />
        <SubmitButton className="btn btn-dark btn-lg w-full">Log in</SubmitButton>
      </form>
      <p className="mt-6 text-center text-[12.5px] text-slate">
        New to DataForge? <Link href="/signup" className="font-medium text-navy hover:underline">Create an account</Link>
        <Link href="/admin-login" className="mt-4 block text-teal-dark hover:underline">Admin sign-in</Link>
      </p>
    </>
  );
}

export function SignupForm() {
  const [state, action] = useActionState<FormState, FormData>(signUp, {});
  if (state.ok) return <Sent title="Check your email" email={state.message}>Click it to verify your account, then log in.</Sent>;
  return (
    <>
      <Heading title={<>Create your <span className="accent">account.</span></>} sub="Already applied? Use the same email as your application." />
      <form action={action} className="space-y-4" noValidate>
        <Field label="Full name" name="full_name" autoComplete="name" defaultValue={state.fields?.full_name} required />
        <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={state.fields?.email} required />
        <Field label="Password" name="password" type="password" autoComplete="new-password" required hint="At least 8 characters." />
        <FormError message={state.error} />
        <SubmitButton className="btn btn-dark btn-lg w-full">Create account</SubmitButton>
      </form>
      <p className="mt-6 text-center text-[12.5px] text-slate">
        Have an account? <Link href="/login" className="font-medium text-navy hover:underline">Log in</Link>
      </p>
    </>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState<FormState, FormData>(requestPasswordReset, {});
  if (state.ok) return <Sent title="Check your email" email={state.message}>If an account exists, you can reset your password from there.</Sent>;
  return (
    <>
      <Heading title={<>Reset your <span className="accent">password.</span></>} sub="Enter your email and we'll send you a reset link." />
      <form action={action} className="space-y-4" noValidate>
        <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={state.fields?.email} required />
        <FormError message={state.error} />
        <SubmitButton className="btn btn-dark btn-lg w-full">Send reset link</SubmitButton>
      </form>
      <p className="mt-6 text-center text-[12.5px] text-slate"><Link href="/login" className="font-medium text-navy hover:underline">Back to log in</Link></p>
    </>
  );
}

export function ResetForm() {
  const [state, action] = useActionState<FormState, FormData>(updatePassword, {});
  return (
    <>
      <Heading title={<>Choose a new <span className="accent">password.</span></>} sub="Use at least 8 characters." />
      <form action={action} className="space-y-4" noValidate>
        <Field label="New password" name="password" type="password" autoComplete="new-password" required />
        <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" required />
        <FormError message={state.error} />
        <SubmitButton className="btn btn-dark btn-lg w-full">Update password</SubmitButton>
      </form>
    </>
  );
}
