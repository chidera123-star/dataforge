import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteQuestion, saveQuestion, setQuestionActive } from "@/app/actions/admin";
import { ActionForm, ActionSubmit, Submit } from "@/components/app/forms";
import { Empty, Page, PageHeader, Panel, Pill, Skeleton, Stats, Table, TableEmpty, Td } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { personName } from "@/lib/admin";
import { dateShort, one, type One } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Assessments" };

const AREAS = ["Data Fundamentals", "Excel", "SQL", "Power BI", "Python", "Analytical Thinking"];

type Q = { id?: string; area?: string; prompt?: string; options?: string[]; answer?: number; sort_order?: number; is_active?: boolean };

function QuestionForm({ q = {} }: { q?: Q }) {
  return (
    <ActionForm action={saveQuestion} resetOnSuccess={!q.id} className="space-y-3">
      {q.id && <input type="hidden" name="id" value={q.id} />}
      <div className="grid gap-3 sm:grid-cols-[1fr_90px]">
        <label className="block">
          <span className="field-label">Skill area</span>
          <select name="area" required defaultValue={q.area ?? ""} className="field">
            <option value="" disabled>Choose…</option>
            {AREAS.map((a) => <option key={a}>{a}</option>)}
          </select>
        </label>
        <label className="block"><span className="field-label">Order</span><input name="sort_order" type="number" defaultValue={q.sort_order ?? 0} className="field" /></label>
      </div>
      <label className="block"><span className="field-label">Question</span><textarea name="prompt" rows={2} required defaultValue={q.prompt ?? ""} className="field" /></label>
      <label className="block"><span className="field-label">Options (one per line)</span><textarea name="options" rows={4} required defaultValue={(q.options ?? []).join("\n")} className="field font-mono !text-[12px]" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block"><span className="field-label">Correct option number</span><input name="answer" type="number" min={1} max={6} required defaultValue={q.answer != null ? q.answer + 1 : ""} className="field" /></label>
        <label className="mt-6 flex items-center gap-2 text-[12.5px] text-ink"><input type="checkbox" name="is_active" defaultChecked={q.is_active ?? true} className="h-4 w-4 accent-[#0B1F3A]" /> In use</label>
      </div>
      <ActionSubmit className="btn btn-dark !h-9">{q.id ? "Save question" : "Add question"}</ActionSubmit>
    </ActionForm>
  );
}

export default function AssessmentsAdminPage() {
  return (
    <Page>
      <PageHeader
        eyebrow="Admin"
        title="Skills assessment"
        desc="Manage the question bank. Scores are calculated in the database from the scoring rules in Settings, so students can't alter their results."
        action={<Link href="/admin/settings" className="btn btn-outline">Scoring rules</Link>}
      />
      <Suspense fallback={<Skeleton h={640} />}>
        <Assessments />
      </Suspense>
    </Page>
  );
}

async function Assessments() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: qs }, { data: results }, settings] = await Promise.all([
    supabase.from("assessment_questions").select("id, area, prompt, options, answer, sort_order, is_active").order("area").order("sort_order"),
    supabase.from("assessment_results").select("id, overall, level, taken_at, student:profiles(id, full_name, email)").order("taken_at", { ascending: false }).limit(50),
    getSettings(),
  ]);
  const active = (qs ?? []).filter((q) => q.is_active);
  const avg = results?.length ? Math.round(results.reduce((n, r) => n + r.overall, 0) / results.length) : null;
  const passed = (results ?? []).filter((r) => r.overall >= settings.assessment_pass_mark).length;

  return (
    <>
      <Stats
        items={[
          { v: active.length, l: "Questions in use" },
          { v: results?.length ?? 0, l: "Recent attempts" },
          { v: avg == null ? "—" : `${avg}/100`, l: "Average score" },
          { v: results?.length ? `${Math.round((passed / results.length) * 100)}%` : "—", l: `At or above pass mark (${settings.assessment_pass_mark})` },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          {AREAS.map((area) => {
            const list = (qs ?? []).filter((q) => q.area === area);
            return (
              <Panel key={area} title={`${area} · ${list.filter((q) => q.is_active).length} in use`}>
                {list.length ? (
                  <ul className="divide-y divide-line">
                    {list.map((q) => (
                      <li key={q.id} className="py-3">
                        <details className="group">
                          <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
                            <span className={`text-[12.5px] ${q.is_active ? "text-ink" : "text-muted line-through"}`}>{q.prompt}</span>
                            <span className="shrink-0 text-[11px] text-orange-600 group-open:hidden">Edit</span>
                          </summary>
                          <ol className="mt-2 space-y-0.5 pl-1 text-[12px]">
                            {(q.options as string[]).map((o, i) => <li key={i} className={i === q.answer ? "font-medium text-success" : "text-slate"}>{i + 1}. {o}</li>)}
                          </ol>
                          <div className="mt-3 rounded-xl bg-mist p-4"><QuestionForm q={q} /></div>
                          <div className="mt-2 flex gap-3">
                            <form action={setQuestionActive}>
                              <input type="hidden" name="id" value={q.id} />
                              <input type="hidden" name="active" value={q.is_active ? "0" : "1"} />
                              <Submit className="text-[11.5px] text-slate hover:underline">{q.is_active ? "Retire" : "Reactivate"}</Submit>
                            </form>
                            <form action={deleteQuestion}>
                              <input type="hidden" name="id" value={q.id} />
                              <Submit className="text-[11.5px] text-error hover:underline" confirm="Delete this question?">Delete</Submit>
                            </form>
                          </div>
                        </details>
                      </li>
                    ))}
                  </ul>
                ) : <Empty>No questions in this area yet.</Empty>}
              </Panel>
            );
          })}
        </div>
        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Panel title="Add a question"><QuestionForm /></Panel>
          <div>
            <h2 className="mb-3 text-[13px] font-semibold text-navy">Latest results</h2>
            <Table head={["Student", "Score", "Date"]} minWidth={0} empty={!results?.length && <TableEmpty>No attempts yet.</TableEmpty>}>
              {(results ?? []).slice(0, 12).map((r) => {
                const s = one(r.student as One<{ id: string; full_name: string | null; email: string | null }>);
                return (
                  <tr key={r.id}>
                    <Td>{s ? <Link href={`/admin/students/${s.id}`} className="text-navy hover:underline">{personName(s)}</Link> : "—"}</Td>
                    <Td><span className="font-medium text-navy">{r.overall}</span> {r.level && <Pill>{r.level}</Pill>}</Td>
                    <Td className="text-slate">{dateShort(r.taken_at)}</Td>
                  </tr>
                );
              })}
            </Table>
          </div>
        </div>
      </div>
    </>
  );
}
