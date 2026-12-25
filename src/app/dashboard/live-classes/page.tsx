import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarClock, Download, PlayCircle, Video } from "lucide-react";
import { Empty, Page, PageHeader, Panel, Pill, Skeleton, Stats } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { dateTime, one, type One } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { getEnrolments } from "@/lib/student";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Live Classes" };

export default function LiveClassesPage() {
  return (
    <Page>
      <PageHeader eyebrow="Live Classes" title="Live classes" desc="Your timetable, one-click join links, recordings and attendance. Attendance counts towards your certificate." />
      <Suspense fallback={<Skeleton h={420} />}>
        <Classes />
      </Suspense>
    </Page>
  );
}

async function Classes() {
  const viewer = await getViewer();
  const enrolments = await getEnrolments(viewer.id);
  const cohortIds = enrolments.map((e) => e.cohort.id);
  if (!cohortIds.length) return <Empty>Your class timetable appears here once you join a cohort.</Empty>;

  const supabase = await createClient();
  const [{ data }, att, settings] = await Promise.all([
    supabase
      .from("live_classes")
      .select("id, title, starts_at, duration_min, meeting_url, recording_url, resources_url, notes, cohort_id, instructor:profiles(full_name)")
      .in("cohort_id", cohortIds)
      .order("starts_at"),
    supabase.from("attendance").select("live_class_id").eq("student_id", viewer.id),
    getSettings(),
  ]);
  const attended = new Set((att.data ?? []).map((a) => a.live_class_id));
  const now = new Date().getTime();
  const classes = (data ?? []).map((c) => {
    const start = new Date(c.starts_at).getTime();
    const end = start + (c.duration_min ?? 60) * 60e3;
    return { ...c, instructor: one(c.instructor as One<{ full_name: string | null }>)?.full_name, start, end, live: now >= start - 15 * 60e3 && now <= end };
  });
  const upcoming = classes.filter((c) => c.end >= now);
  const past = classes.filter((c) => c.end < now).reverse();
  const rate = past.length ? Math.round((past.filter((c) => attended.has(c.id)).length / past.length) * 100) : null;
  const cohortName = (id: string) => enrolments.find((e) => e.cohort.id === id)?.cohort.name ?? "";

  return (
    <>
      <Stats
        cols={3}
        items={[
          { v: upcoming.length, l: "Upcoming sessions" },
          { v: past.length, l: "Sessions held" },
          { v: rate == null ? "—" : `${rate}%`, l: `Attendance (${settings.attendance_required_pct}% needed)`, hot: rate != null && rate < settings.attendance_required_pct },
        ]}
      />

      <Panel title="Timetable" action={<span className="text-[11.5px] text-muted">Classes run on {settings.meeting_platform} · times in WAT</span>}>
        {upcoming.length ? (
          <ul className="divide-y divide-line">
            {upcoming.map((c) => (
              <li key={c.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${c.live ? "bg-orange text-navy" : "bg-ice text-teal-dark"}`}><CalendarClock className="h-4 w-4" /></span>
                  <div>
                    <p className="flex flex-wrap items-center gap-2 text-[13.5px] font-medium text-navy">{c.title} {c.live && <Pill tone="orange">Live now</Pill>}</p>
                    <p className="text-[12px] text-muted">{dateTime(c.starts_at)} · {c.duration_min} min{c.instructor ? ` · ${c.instructor}` : ""} · {cohortName(c.cohort_id)}</p>
                    {c.notes && <p className="mt-1 text-[12px] text-slate">{c.notes}</p>}
                  </div>
                </div>
                {c.meeting_url ? (
                  <a href={`/dashboard/live-classes/${c.id}/join`} target="_blank" rel="noreferrer" className="btn btn-teal shrink-0"><Video className="h-3.5 w-3.5" /> Join Class</a>
                ) : (
                  <span className="text-[11.5px] text-muted">Link coming soon</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No upcoming classes. New sessions appear here as soon as they&apos;re scheduled.</Empty>
        )}
      </Panel>

      <Panel title="Recordings and resources">
        {past.length ? (
          <ul className="divide-y divide-line">
            {past.map((c) => (
              <li key={c.id} className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[13px] font-medium text-navy">{c.title}</p>
                  <p className="text-[11.5px] text-muted">{dateTime(c.starts_at)}{c.instructor ? ` · ${c.instructor}` : ""}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={attended.has(c.id) ? "teal" : "neutral"}>{attended.has(c.id) ? "Attended" : "Missed"}</Pill>
                  {c.recording_url && <a href={c.recording_url} target="_blank" rel="noreferrer" className="btn btn-outline !h-8 !px-3 !text-[12px]"><PlayCircle className="h-3.5 w-3.5" /> Recording</a>}
                  {c.resources_url && <a href={c.resources_url} target="_blank" rel="noreferrer" className="btn btn-outline !h-8 !px-3 !text-[12px]"><Download className="h-3.5 w-3.5" /> Notes</a>}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Recordings and slides appear here after each class.</Empty>
        )}
      </Panel>
    </>
  );
}
