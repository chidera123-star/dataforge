import type { Metadata } from "next";
import { Suspense } from "react";
import { submitAssessment } from "@/app/actions/student";
import { ActionForm, ActionSubmit } from "@/components/app/forms";
import { Empty, Page, PageHeader, Skeleton } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Skills assessment" };

export default function TakeAssessmentPage() {
  return (
    <Page narrow>
      <PageHeader
        eyebrow="Assessment"
        back={{ href: "/dashboard/assessments", label: "Assessments" }}
        title="Skills assessment"
        desc="Pick the best answer. If you don't know, leave it blank: guessing makes your placement less accurate."
      />
      <Suspense fallback={<Skeleton h={640} />}>
        <Questions />
      </Suspense>
    </Page>
  );
}

async function Questions() {
  await getViewer();
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_assessment");
  const questions = (data ?? []) as { id: string; area: string; prompt: string; options: string[] }[];
  if (!questions.length) return <Empty>The assessment isn&apos;t open yet. Check back soon.</Empty>;

  const areas = [...new Set(questions.map((q) => q.area))];
  let n = 0;
  return (
    <ActionForm action={submitAssessment} className="space-y-6">
      {areas.map((area) => (
        <section key={area} className="rounded-2xl border border-line bg-white">
          <h2 className="border-b border-line px-6 py-4 text-[13px] font-semibold text-navy">{area}</h2>
          <div className="divide-y divide-line">
            {questions.filter((q) => q.area === area).map((q) => {
              n += 1;
              return (
                <fieldset key={q.id} className="px-6 py-5">
                  <legend className="text-[13.5px] font-medium text-navy"><span className="mr-2 font-mono text-[11px] text-muted">{String(n).padStart(2, "0")}</span>{q.prompt}</legend>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {q.options.map((o, i) => (
                      <label key={i} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3.5 py-2.5 text-[12.5px] text-ink transition-colors hover:border-teal has-[:checked]:border-teal has-[:checked]:bg-ice/60">
                        <input type="radio" name={`q:${q.id}`} value={i} className="accent-[#0E9AA7]" />
                        {o}
                      </label>
                    ))}
                  </div>
                </fieldset>
              );
            })}
          </div>
        </section>
      ))}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white p-5">
        <p className="text-[12.5px] text-slate">{questions.length} questions · your report appears straight after</p>
        <ActionSubmit className="btn btn-teal btn-lg">See my results</ActionSubmit>
      </div>
    </ActionForm>
  );
}
