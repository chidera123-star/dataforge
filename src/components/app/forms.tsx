"use client";

import { createContext, useContext, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, FileUp, Loader2, X } from "lucide-react";
import type { FormState } from "@/app/actions/types";
import { createClient } from "@/lib/supabase/client";

const PendingCtx = createContext(false);

/**
 * Form bound to a server action that returns FormState. Unlike a plain form
 * action, field values survive a validation error.
 */
export function ActionForm({
  action, children, className = "space-y-4", resetOnSuccess = false, onDone,
}: {
  action: (form: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  onDone?: () => void;
}) {
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        // Include the clicked button's name/value (e.g. intent=submit)
        const data = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
        start(async () => {
          // A redirecting action resolves without a state
          const res = (await action(data)) ?? {};
          setState(res);
          if (res.ok) {
            if (resetOnSuccess) form.reset();
            onDone?.();
          }
        });
      }}
    >
      <PendingCtx.Provider value={pending}>
        {children}
        {state.error && (
          <p role="alert" className="flex items-start gap-2 rounded-lg border border-error/20 bg-error/5 px-3 py-2 text-[12.5px] text-error">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {state.error}
          </p>
        )}
        {state.ok && state.message && (
          <p role="status" className="flex items-center gap-1.5 text-[12.5px] text-success">
            <CheckCircle2 className="h-3.5 w-3.5" /> {state.message}
          </p>
        )}
      </PendingCtx.Provider>
    </form>
  );
}

export function ActionSubmit({
  children, className = "btn btn-teal", name, value,
}: { children: React.ReactNode; className?: string; name?: string; value?: string }) {
  const pending = useContext(PendingCtx);
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={`${className} disabled:opacity-60`}>
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  );
}

/** Submit button for plain `<form action={serverAction}>`, with optional confirm step. */
export function Submit({
  children, className = "btn btn-outline !h-8 !px-3 !text-[12px]", confirm, name, value,
}: { children: React.ReactNode; className?: string; confirm?: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={`${className} disabled:opacity-60`}
    >
      {pending && <Loader2 className="h-3 w-3 animate-spin" />}
      {children}
    </button>
  );
}

/** Select that submits its form as soon as it changes. */
export function AutoSelect({
  name, value, options, className = "field !h-8 !w-auto !rounded-lg !pr-8 !text-[12px]", label,
}: { name: string; value: string; options: { value: string; label: string }[]; className?: string; label: string }) {
  const { pending } = useFormStatus();
  return (
    <select
      name={name}
      defaultValue={value}
      disabled={pending}
      aria-label={label}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className={`${className} disabled:opacity-50`}
    >
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

/**
 * Uploads a file straight from the browser to Supabase Storage, then puts the
 * result in a hidden input: the storage path (private buckets) or public URL.
 */
export function UploadField({
  name, bucket, folder, label, accept, defaultValue = "", returns = "url", hint, maxMb = 25,
}: {
  name: string; bucket: "submissions" | "avatars" | "materials"; folder: string; label: string;
  accept?: string; defaultValue?: string; returns?: "url" | "path"; hint?: string; maxMb?: number;
}) {
  const [value, setValue] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const shown = value ? decodeURIComponent(value.split("/").pop() ?? value).replace(/^\d+-/, "") : "";

  async function upload(file: File) {
    setError("");
    if (file.size > maxMb * 1024 * 1024) return setError(`Files must be under ${maxMb} MB.`);
    setBusy(true);
    const supabase = createClient();
    const safe = file.name.replace(/[^\w.\-]+/g, "_").slice(-80);
    const path = `${folder}/${Date.now()}-${safe}`;
    const { error: err } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
    setBusy(false);
    if (err) return setError("Upload failed. Check the file and try again.");
    setValue(returns === "path" ? path : supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl);
  }

  return (
    <div>
      <span className="field-label">{label}</span>
      <input type="hidden" name={name} value={value} />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-[10px] border border-dashed border-line bg-white px-3 text-left text-[12.5px] text-slate transition-colors hover:border-teal disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" /> : <FileUp className="h-3.5 w-3.5 shrink-0" />}
          <span className="truncate">{busy ? "Uploading…" : shown || "Choose a file"}</span>
        </button>
        {value && !busy && (
          <button type="button" onClick={() => setValue("")} className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-line text-muted hover:text-error" aria-label="Remove file">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload(f);
          e.target.value = "";
        }}
      />
      {error ? <p className="mt-1.5 text-[11px] text-error">{error}</p> : hint && <p className="mt-1.5 text-[11px] text-muted">{hint}</p>}
    </div>
  );
}
