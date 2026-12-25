import { saveLesson } from "@/app/actions/admin";
import { ActionForm, ActionSubmit, UploadField } from "@/components/app/forms";

type Lesson = {
  id?: string; module_id?: string; title?: string; video_url?: string | null; body?: string | null; dataset_url?: string | null;
  resource_url?: string | null; exercise?: string | null; duration_min?: number | null; sort_order?: number; is_published?: boolean;
};

export function LessonForm({ l = {}, modules }: { l?: Lesson; modules: { id: string; label: string }[] }) {
  return (
    <ActionForm action={saveLesson}>
      {l.id && <input type="hidden" name="id" value={l.id} />}
      <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
        <label className="block"><span className="field-label">Lesson title</span><input name="title" required defaultValue={l.title ?? ""} className="field" /></label>
        <label className="block">
          <span className="field-label">Module</span>
          <select name="module_id" required defaultValue={l.module_id ?? ""} className="field">
            <option value="" disabled>Choose…</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
      </div>
      <label className="block"><span className="field-label">Video tutorial link</span><input name="video_url" type="url" defaultValue={l.video_url ?? ""} placeholder="YouTube, Vimeo, Loom or an .mp4 link" className="field" /></label>
      <label className="block"><span className="field-label">Written explanation</span><textarea name="body" rows={8} defaultValue={l.body ?? ""} className="field" placeholder="The lesson text. Blank lines start new paragraphs." /></label>
      <label className="block"><span className="field-label">Exercise</span><textarea name="exercise" rows={3} defaultValue={l.exercise ?? ""} className="field" placeholder="What should the student practise?" /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <UploadField name="dataset_url" bucket="materials" folder="datasets" label="Practice dataset" defaultValue={l.dataset_url ?? ""} maxMb={50} hint="Excel, CSV or ZIP, up to 50 MB" />
        <UploadField name="resource_url" bucket="materials" folder="resources" label="Downloadable files" defaultValue={l.resource_url ?? ""} maxMb={50} hint="Slides, notes or templates" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block"><span className="field-label">Duration (minutes)</span><input name="duration_min" type="number" min={1} defaultValue={l.duration_min ?? ""} className="field" /></label>
        <label className="block"><span className="field-label">Order in module</span><input name="sort_order" type="number" defaultValue={l.sort_order ?? 0} className="field" /></label>
        <label className="mt-6 flex items-center gap-2.5 text-[12.5px] text-ink">
          <input type="checkbox" name="is_published" defaultChecked={l.is_published ?? false} className="h-4 w-4 accent-[#0B1F3A]" /> Published to students
        </label>
      </div>
      <ActionSubmit className="btn btn-dark">{l.id ? "Save lesson" : "Create lesson"}</ActionSubmit>
    </ActionForm>
  );
}
