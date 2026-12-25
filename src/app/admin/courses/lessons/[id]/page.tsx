import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deleteLesson } from "@/app/actions/admin";
import { LessonForm } from "@/components/app/LessonForm";
import { Submit } from "@/components/app/forms";
import { Notice, Page, PageHeader, Panel, Skeleton } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { one, type One } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit lesson" };

export default function LessonEditPage({ params, searchParams }: PageProps<"/admin/courses/lessons/[id]">) {
  return (
    <Page narrow>
      <Suspense fallback={<Skeleton h={720} />}>
        <Edit params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Edit({ params, searchParams }: Pick<PageProps<"/admin/courses/lessons/[id]">, "params" | "searchParams">) {
  await requireAdmin();
  const { id } = await params;
  const { created } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: l } = await supabase.from("lessons").select("*, module:modules(programme_id)").eq("id", id).maybeSingle();
  if (!l) notFound();
  const programmeId = one(l.module as One<{ programme_id: string }>)?.programme_id;
  const { data: modules } = await supabase.from("modules").select("id, stage, title").eq("programme_id", programmeId ?? "").order("stage").order("sort_order");
  const back = `/admin/courses?programme=${programmeId}`;

  return (
    <>
      <PageHeader eyebrow="Lesson" back={{ href: back, label: "Courses and modules" }} title={l.title} desc={l.is_published ? "Published: enrolled students can see this lesson." : "Draft: students can't see this lesson yet."} />
      {created && <Notice>Lesson created. Add the video, text and files, then tick Published when it&apos;s ready.</Notice>}
      <Panel>
        <LessonForm l={l} modules={(modules ?? []).map((m) => ({ id: m.id, label: `Stage ${m.stage} · ${m.title}` }))} />
      </Panel>
      <form action={deleteLesson}>
        <input type="hidden" name="id" value={l.id} />
        <input type="hidden" name="back" value={back} />
        <Submit className="text-[12px] text-error hover:underline" confirm="Delete this lesson? Student progress on it is removed too.">Delete lesson</Submit>
      </form>
    </>
  );
}
