import { saveCohort, saveProgramme } from "@/app/actions/admin";
import { ActionForm, ActionSubmit } from "@/components/app/forms";

type Programme = {
  id?: string; slug?: string; title?: string; tagline?: string | null; summary?: string | null; level?: string | null;
  duration?: string | null; format?: string | null; fee_amount?: number | null; fee_currency?: string | null; is_published?: boolean; sort_order?: number;
};

export function ProgrammeForm({ p = {} }: { p?: Programme }) {
  return (
    <ActionForm action={saveProgramme}>
      {p.id && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="field-label">Title</span><input name="title" required defaultValue={p.title ?? ""} className="field" /></label>
        <label className="block"><span className="field-label">URL slug</span><input name="slug" required defaultValue={p.slug ?? ""} placeholder="sql-fundamentals" className="field font-mono" /></label>
      </div>
      <label className="block"><span className="field-label">Tagline</span><input name="tagline" defaultValue={p.tagline ?? ""} className="field" /></label>
      <label className="block"><span className="field-label">Summary</span><textarea name="summary" rows={3} defaultValue={p.summary ?? ""} className="field" /></label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block"><span className="field-label">Level</span><input name="level" defaultValue={p.level ?? ""} placeholder="Beginner" className="field" /></label>
        <label className="block"><span className="field-label">Duration</span><input name="duration" defaultValue={p.duration ?? ""} placeholder="6 weeks" className="field" /></label>
        <label className="block"><span className="field-label">Format</span><input name="format" defaultValue={p.format ?? "100% online"} className="field" /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block"><span className="field-label">Fee</span><input name="fee_amount" inputMode="decimal" defaultValue={p.fee_amount ?? ""} placeholder="250000" className="field" /></label>
        <label className="block"><span className="field-label">Currency</span><input name="fee_currency" defaultValue={p.fee_currency ?? "NGN"} maxLength={3} className="field uppercase" /></label>
        <label className="block"><span className="field-label">Display order</span><input name="sort_order" type="number" defaultValue={p.sort_order ?? 0} className="field" /></label>
      </div>
      <label className="flex items-center gap-2.5 text-[12.5px] text-ink">
        <input type="checkbox" name="is_published" defaultChecked={p.is_published ?? true} className="h-4 w-4 accent-[#0B1F3A]" /> Published on the website
      </label>
      <ActionSubmit className="btn btn-dark">{p.id ? "Save programme" : "Create programme"}</ActionSubmit>
    </ActionForm>
  );
}

type Cohort = { id?: string; name?: string; starts_on?: string | null; ends_on?: string | null; format?: string | null; enrolment_open?: boolean };

export function CohortForm({ programmeId, c = {}, compact }: { programmeId: string; c?: Cohort; compact?: boolean }) {
  return (
    <ActionForm action={saveCohort} resetOnSuccess={!c.id}>
      {c.id && <input type="hidden" name="id" value={c.id} />}
      <input type="hidden" name="programme_id" value={programmeId} />
      <div className={`grid gap-3 ${compact ? "sm:grid-cols-2" : "sm:grid-cols-4"}`}>
        <label className="block"><span className="field-label">Name</span><input name="name" required defaultValue={c.name ?? ""} placeholder="Cohort 2" className="field" /></label>
        <label className="block"><span className="field-label">Starts</span><input name="starts_on" type="date" defaultValue={c.starts_on ?? ""} className="field" /></label>
        <label className="block"><span className="field-label">Ends</span><input name="ends_on" type="date" defaultValue={c.ends_on ?? ""} className="field" /></label>
        <label className="block"><span className="field-label">Format</span><input name="format" defaultValue={c.format ?? "100% online"} className="field" /></label>
      </div>
      <label className="flex items-center gap-2.5 text-[12.5px] text-ink">
        <input type="checkbox" name="enrolment_open" defaultChecked={c.enrolment_open ?? true} className="h-4 w-4 accent-[#0B1F3A]" /> Enrolment open (shown as the next cohort on the website)
      </label>
      <ActionSubmit className="btn btn-dark">{c.id ? "Save cohort" : "Create cohort"}</ActionSubmit>
    </ActionForm>
  );
}
