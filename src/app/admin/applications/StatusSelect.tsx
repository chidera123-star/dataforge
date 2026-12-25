"use client";

import { useFormStatus } from "react-dom";
import { applicationStatuses } from "@/lib/content";

export function StatusSelect({ value }: { value: string }) {
  const { pending } = useFormStatus();
  return (
    <select
      name="status"
      defaultValue={value}
      disabled={pending}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className="field !h-8 !w-[150px] !rounded-lg !text-[12px] disabled:opacity-50"
      aria-label="Change status"
    >
      {applicationStatuses.filter((s) => s.key !== "enrolled" || value === "enrolled").map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
    </select>
  );
}
