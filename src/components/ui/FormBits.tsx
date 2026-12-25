"use client";

import { useFormStatus } from "react-dom";
import { AlertCircle, Loader2 } from "lucide-react";

export function SubmitButton({ children, className = "btn btn-primary btn-lg w-full" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${className} disabled:opacity-60`}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-error/20 bg-error/5 px-3 py-2.5 text-[12.5px] text-error">
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      {message}
    </div>
  );
}

export function Field({
  label, name, type = "text", placeholder, defaultValue, required, autoComplete, hint,
}: {
  label: string; name: string; type?: string; placeholder?: string; defaultValue?: string; required?: boolean; autoComplete?: string; hint?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="field-label">{label}{required && <span className="text-orange-600"> *</span>}</label>
      <input id={name} name={name} type={type} placeholder={placeholder} defaultValue={defaultValue} required={required} autoComplete={autoComplete} className="field" />
      {hint && <p className="mt-1.5 text-[11px] text-muted">{hint}</p>}
    </div>
  );
}
