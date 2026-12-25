import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Database, Download, Lock, PenLine } from "lucide-react";
import { toggleLessonComplete } from "@/app/actions/student";
import { Submit } from "@/components/app/forms";
import { Page, Pill, Skeleton } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { embedUrl } from "@/lib/format";
import { getLearning } from "@/lib/student";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Lesson" };

export default function LessonPage({ params }: PageProps<"/dashboard/learning/[lessonId]">) {
  return (
    <Page narrow>
      <Suspense fallback={<Skeleton h={560} />}>
        <Lesson params={params} />
      </Suspense>
    </Page>
  );
}

async function Lesson({ params }: { params: PageProps<"/dashboard/learning/[lessonId]">["params"] }) {
  const { lessonId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(lessonId)) notFound();
  const viewer = await getViewer();
  const supabase = await createClient();
  const [{ data: lesson }, learning] = await Promise.all([
    supabase.from("lessons").select("id, title, body, video_url, dataset_url, resource_url, exercise, duration_min, module:modules(title, stage)").eq("id", lessonId).maybeSingle(),
    getLearning(viewer.id),
  ]);
  if (!lesson) notFound();

  // Locate the lesson in the student's pathway for stage state and prev / next
  const prog = learning.find((p) => p.stages.some((s) => s.modules.some((m) => m.lessons.some((l) => l.id === lessonId))));
  const flat = prog?.stages.flatMap((s) => s.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, state: s.state })))) ?? [];
  const idx = flat.findIndex((l) => l.id === lessonId);
  const here = flat[idx];
  const prev = idx > 0 ? flat[idx - 1] : null;
  const next = idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : null;
  const stage = prog?.stages.find((s) => s.modules.some((m) => m.lessons.some((l) => l.id === lessonId)));
  const mod = Array.isArray(lesson.module) ? lesson.module[0] : lesson.module;

  if (here?.state === "locked") {
    return (
      <div className="rounded-2xl border border-line bg-white px-6 py-16 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-mist text-muted"><Lock className="h-4 w-4" /></span>
        <p className="mt-4 text-[15px] font-medium text-navy">This lesson is locked</p>
        <p className="mt-1 text-[13px] text-slate">Finish the earlier stages of your pathway to unlock {stage?.area ?? "this stage"}.</p>
        <Link href="/dashboard/learning" className="btn btn-outline mt-6">Back to materials</Link>
      </div>
    );
  }

  const video = embedUrl(lesson.video_url);
  const done = here?.done ?? false;

  return (
    <>
      <div>
        <Link href="/dashboard/learning" className="inline-flex items-center gap-1 text-[12px] text-muted hover:text-navy"><ArrowLeft className="h-3 w-3" /> Learning materials</Link>
        <p className="mt-3 text-[12px] text-muted">{stage ? `Stage ${stage.stage} · ${stage.area}` : ""}{mod?.title ? ` · ${mod.title}` : ""}</p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[28px] font-semibold tracking-[-0.035em] text-navy">{lesson.title}</h1>
          {done && <Pill tone="teal">Completed</Pill>}
        </div>
        {lesson.duration_min && <p className="mt-1 text-[12px] text-muted">{lesson.duration_min} min</p>}
      </div>

      {video ? (
        <div className="aspect-video overflow-hidden rounded-2xl border border-line bg-navy">
          {/\.(mp4|webm)$/i.test(video) ? (
            <video src={video} controls className="h-full w-full" />
          ) : (
            <iframe src={video} title={lesson.title} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture" allowFullScreen />
          )}
        </div>
      ) : lesson.video_url ? (
        <a href={lesson.video_url} target="_blank" rel="noreferrer" className="btn btn-dark">Watch the video tutorial</a>
      ) : null}

      {lesson.body && (
        <article className="rounded-2xl border border-line bg-white p-7 text-[14px] leading-[1.75] text-ink">
          <div className="whitespace-pre-line">{lesson.body}</div>
        </article>
      )}

      {(lesson.dataset_url || lesson.resource_url) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {lesson.dataset_url && (
            <a href={lesson.dataset_url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-2xl border border-line bg-white p-5 hover:border-teal">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ice text-teal-dark"><Database className="h-4 w-4" /></span>
              <span><span className="block text-[13px] font-medium text-navy">Practice dataset</span><span className="text-[11.5px] text-muted">Download to follow along</span></span>
            </a>
          )}
          {lesson.resource_url && (
            <a href={lesson.resource_url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-2xl border border-line bg-white p-5 hover:border-teal">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ice text-teal-dark"><Download className="h-4 w-4" /></span>
              <span><span className="block text-[13px] font-medium text-navy">Downloadable files</span><span className="text-[11.5px] text-muted">Slides, notes and templates</span></span>
            </a>
          )}
        </div>
      )}

      {lesson.exercise && (
        <section className="rounded-2xl border border-orange/30 bg-orange-50 p-6">
          <h2 className="flex items-center gap-2 text-[13px] font-semibold text-navy"><PenLine className="h-3.5 w-3.5 text-orange-600" /> Exercise</h2>
          <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-ink">{lesson.exercise}</p>
        </section>
      )}

      <div className="flex flex-col items-stretch justify-between gap-3 border-t border-line pt-6 sm:flex-row sm:items-center">
        {prev && prev.state !== "locked" ? (
          <Link href={`/dashboard/learning/${prev.id}`} className="btn btn-ghost !px-0"><ArrowLeft className="h-3.5 w-3.5" /> {prev.title}</Link>
        ) : <span />}
        {here && (
          <form action={toggleLessonComplete} className="flex gap-2">
            <input type="hidden" name="lesson_id" value={lesson.id} />
            <input type="hidden" name="done" value={done ? "1" : "0"} />
            {next && <input type="hidden" name="next" value={next.id} />}
            {done ? (
              <>
                <Submit className="btn btn-outline">Mark as not done</Submit>
                {next && <Link href={`/dashboard/learning/${next.id}`} className="btn btn-teal">Next lesson <ArrowRight className="h-3.5 w-3.5" /></Link>}
              </>
            ) : (
              <Submit className="btn btn-teal"><CheckCircle2 className="h-4 w-4" /> {next ? "Complete and continue" : "Mark complete"}</Submit>
            )}
          </form>
        )}
      </div>
    </>
  );
}
