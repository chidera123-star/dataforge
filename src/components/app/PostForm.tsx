import { savePost } from "@/app/actions/admin";
import { ActionForm, ActionSubmit, UploadField } from "@/components/app/forms";

type P = { id?: string; title?: string; slug?: string; excerpt?: string | null; body?: string | null; tag?: string | null; cover_url?: string | null; read_minutes?: number | null; is_published?: boolean };

export function PostForm({ p = {} }: { p?: P }) {
  return (
    <ActionForm action={savePost}>
      {p.id && <input type="hidden" name="id" value={p.id} />}
      <label className="block"><span className="field-label">Title</span><input name="title" required defaultValue={p.title ?? ""} className="field" /></label>
      <div className="grid gap-3 sm:grid-cols-[1fr_160px_110px]">
        <label className="block"><span className="field-label">URL slug</span><input name="slug" defaultValue={p.slug ?? ""} placeholder="Made from the title if empty" className="field font-mono" /></label>
        <label className="block"><span className="field-label">Tag</span><input name="tag" defaultValue={p.tag ?? ""} placeholder="Excel" className="field" /></label>
        <label className="block"><span className="field-label">Minutes to read</span><input name="read_minutes" type="number" min={1} defaultValue={p.read_minutes ?? ""} className="field" /></label>
      </div>
      <label className="block"><span className="field-label">Excerpt</span><textarea name="excerpt" rows={2} defaultValue={p.excerpt ?? ""} className="field" /></label>
      <label className="block"><span className="field-label">Article</span><textarea name="body" rows={16} defaultValue={p.body ?? ""} className="field" placeholder="Blank lines start new paragraphs." /></label>
      <UploadField name="cover_url" bucket="materials" folder="blog" label="Cover image" accept="image/*" defaultValue={p.cover_url ?? ""} maxMb={5} />
      <label className="flex items-center gap-2.5 text-[12.5px] text-ink">
        <input type="checkbox" name="is_published" defaultChecked={p.is_published ?? false} className="h-4 w-4 accent-[#0B1F3A]" /> Published on the Resources page
      </label>
      <ActionSubmit className="btn btn-dark">{p.id ? "Save article" : "Create article"}</ActionSubmit>
    </ActionForm>
  );
}
