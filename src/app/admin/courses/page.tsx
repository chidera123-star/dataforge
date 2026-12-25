import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pencil } from "lucide-react";
import { deleteModule, saveModule, setLessonPublished } from "@/app/actions/admin";
import { LessonForm } from "@/components/app/LessonForm";
import { ActionForm, ActionSubmit, Submit } from "@/components/app/forms";
import { Empty, Page, PageHeader, Panel, Pill, Skeleton } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getProgrammes } from "@/lib/admin";
import { pathway } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Courses & Modules" };

export default function CoursesPage({ searchParams }: PageProps<"/admin/courses">) {
  return (
    <Page>
      <PageHeader eyebrow="Admin" title="Courses and modules" desc="Build each programme's curriculum: pathway stages hold modules, modules hold lessons. Students only see published lessons." />
      <Suspense fallback={<Skeleton h={640} />}>
        <Courses searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Courses({ searchParams }: { searchParams: PageProps<"/admin/courses">["searchParams"] }) {
  await requireAdmin();
  const programmes = await getProgrammes();
  const raw = (await searchParams).programme;
  const selected = programmes.find((p) => p.id === raw) ?? programmes[0];
  if (!selected) return <Empty action={<Link href="/admin/programmes" className="btn btn-dark">Add a programme</Link>}>Create a programme first.</Empty>;

  const supabase = await createClient();
  const { data: modules } = await supabase
    .from("modules")
    .select("id, stage, title, sort_order, lessons(id, title, sort_order, is_published, duration_min)")
    .eq("programme_id", selected.id)
    .order("stage")
    .order("sort_order");
  type L = { id: string; title: string; sort_order: number; is_published: boolean; duration_min: number | null };
  const options = (modules ?? []).map((m) => ({ id: m.id, label: `Stage ${m.stage} · ${m.title}` }));

  return (
    <>
      <nav className="flex flex-wrap gap-1.5">
        {programmes.map((p) => (
          <Link key={p.id} href={`/admin/courses?programme=${p.id}`} className={`rounded-full px-3 py-1.5 text-[12px] ${p.id === selected.id ? "bg-navy text-white" : "border border-line text-slate hover:border-navy"}`}>{p.title}</Link>
        ))}
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          {pathway.map((s) => {
            const mods = (modules ?? []).filter((m) => m.stage === s.stage);
            return (
              <section key={s.stage} className="rounded-2xl border border-line bg-white">
                <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-navy font-mono text-[11px] text-white">{s.stage}</span>
                  <div><p className="text-[13px] font-semibold text-navy">{s.area}</p><p className="text-[11px] text-muted">{s.outcome}</p></div>
                </div>
                {mods.length ? mods.map((m) => {
                  const lessons = ((m.lessons ?? []) as L[]).sort((a, b) => a.sort_order - b.sort_order);
                  return (
                    <div key={m.id} className="border-b border-line px-5 py-4 last:border-0">
                      <details className="group">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
                          <span className="text-[12.5px] font-semibold text-navy">{m.title} <span className="font-normal text-muted">· {lessons.length} lessons</span></span>
                          <span className="text-[11.5px] text-muted group-open:hidden">Edit</span>
                        </summary>
                        <div className="mt-3 rounded-xl bg-mist p-4">
                          <ActionForm action={saveModule} className="space-y-3">
                            <input type="hidden" name="id" value={m.id} />
                            <input type="hidden" name="programme_id" value={selected.id} />
                            <div className="grid gap-3 sm:grid-cols-[1fr_150px_90px]">
                              <input name="title" defaultValue={m.title} className="field" aria-label="Module title" />
                              <select name="stage" defaultValue={m.stage} className="field" aria-label="Stage">{pathway.map((p) => <option key={p.stage} value={p.stage}>Stage {p.stage}</option>)}</select>
                              <input name="sort_order" type="number" defaultValue={m.sort_order} className="field" aria-label="Order" />
                            </div>
                            <ActionSubmit className="btn btn-dark !h-8 !text-[12px]">Save module</ActionSubmit>
                          </ActionForm>
                          <form action={deleteModule} className="mt-2">
                            <input type="hidden" name="id" value={m.id} />
                            <Submit className="text-[11.5px] text-error hover:underline" confirm={`Delete "${m.title}" and all its lessons?`}>Delete module</Submit>
                          </form>
                        </div>
                      </details>
                      <ul className="mt-2 space-y-1">
                        {lessons.map((l) => (
                          <li key={l.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[12.5px] hover:bg-mist">
                            <Link href={`/admin/courses/lessons/${l.id}`} className="flex min-w-0 items-center gap-2 text-ink hover:underline">
                              <Pencil className="h-3 w-3 shrink-0 text-muted" /><span className="truncate">{l.title}</span>
                            </Link>
                            <form action={setLessonPublished} className="shrink-0">
                              <input type="hidden" name="id" value={l.id} />
                              <input type="hidden" name="publish" value={l.is_published ? "0" : "1"} />
                              <button className="cursor-pointer">{l.is_published ? <Pill tone="success">Published</Pill> : <Pill>Draft</Pill>}</button>
                            </form>
                          </li>
                        ))}
                        {!lessons.length && <li className="px-2 text-[12px] text-muted">No lessons yet.</li>}
                      </ul>
                    </div>
                  );
                }) : <p className="px-5 py-4 text-[12px] text-muted">No modules in this stage.</p>}
              </section>
            );
          })}
        </div>

        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Panel title="Add a module">
            <ActionForm action={saveModule} resetOnSuccess>
              <input type="hidden" name="programme_id" value={selected.id} />
              <label className="block"><span className="field-label">Module title</span><input name="title" required placeholder="e.g. Pivot tables" className="field" /></label>
              <div className="grid grid-cols-[1fr_100px] gap-3">
                <label className="block">
                  <span className="field-label">Pathway stage</span>
                  <select name="stage" defaultValue="1" className="field">{pathway.map((p) => <option key={p.stage} value={p.stage}>{p.stage}. {p.area}</option>)}</select>
                </label>
                <label className="block"><span className="field-label">Order</span><input name="sort_order" type="number" defaultValue={(modules?.length ?? 0) + 1} className="field" /></label>
              </div>
              <ActionSubmit className="btn btn-dark">Add module</ActionSubmit>
            </ActionForm>
          </Panel>
          <Panel title="Add a lesson">
            {options.length ? <LessonForm modules={options} /> : <p className="text-[12.5px] text-muted">Add a module first.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
