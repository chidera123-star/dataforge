import { saveAssignment } from "@/app/actions/admin";
import { ActionForm, ActionSubmit, UploadField } from "@/components/app/forms";
import type { CohortOption } from "@/lib/admin";
import { toLocalInput } from "@/lib/format";

type A = { id?: string; cohort_id?: string; title?: string; instructions?: string | null; dataset_url?: string | null; due_at?: string | null };

export function AssignmentForm({ a = {}, cohorts }: { a?: A; cohorts: CohortOption[] }) {
  return (
    <ActionForm action={saveAssignment}>
      {a.id && <input type="hidden" name="id" value={a.id} />}
      <label className="block"><span className="field-label">Title</span><input name="title" required defaultValue={a.title ?? ""} placeholder="Clean and analyse sales data" className="field" /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">Cohort</span>
          <select name="cohort_id" required defaultValue={a.cohort_id ?? ""} className="field">
            <option value="" disabled>Choose…</option>
            {cohorts.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <label className="block"><span className="field-label">Due (WAT)</span><input name="due_at" type="datetime-local" defaultValue={toLocalInput(a.due_at)} className="field" /></label>
      </div>
      <label className="block"><span className="field-label">Instructions</span><textarea name="instructions" rows={6} defaultValue={a.instructions ?? ""} className="field" /></label>
      <UploadField name="dataset_url" bucket="materials" folder="assignments" label="Dataset" defaultValue={a.dataset_url ?? ""} maxMb={50} />
      <ActionSubmit className="btn btn-dark">{a.id ? "Save assignment" : "Create and notify cohort"}</ActionSubmit>
    </ActionForm>
  );
}
