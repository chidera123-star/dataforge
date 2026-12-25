import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarClock, MessageCircleQuestion, Video } from "lucide-react";
import { requestMentorship } from "@/app/actions/student";
import { ActionForm, ActionSubmit } from "@/components/app/forms";
import { Avatar, Empty, Page, PageHeader, Panel, Pill, Skeleton, StatePill } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { dateTime, one, type One } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mentorship" };

export default function MentorshipPage() {
  return (
    <Page>
      <PageHeader eyebrow="Mentorship" title="Mentorship" desc="Personal guidance alongside the course: book a session, ask a question and get feedback from your mentor." />
      <Suspense fallback={<Skeleton h={520} />}>
        <Mentorship />
      </Suspense>
    </Page>
  );
}

async function Mentorship() {
  const viewer = await getViewer();
  const supabase = await createClient();
  const [{ data: link }, { data: requests }] = await Promise.all([
    supabase.from("mentor_assignments").select("assigned_at, mentor:profiles!mentor_assignments_mentor_id_fkey(full_name, headline, avatar_url, email)").eq("student_id", viewer.id).maybeSingle(),
    supabase.from("mentorship_requests").select("id, kind, subject, message, preferred_at, status, response, scheduled_at, meeting_url, created_at").eq("student_id", viewer.id).order("created_at", { ascending: false }),
  ]);
  const mentor = one(link?.mentor as One<{ full_name: string | null; headline: string | null; avatar_url: string | null; email: string | null }>);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
      <div className="space-y-6">
        <Panel title="Your mentor">
          {mentor ? (
            <div className="flex items-center gap-4">
              <Avatar name={mentor.full_name} url={mentor.avatar_url} size={52} />
              <div>
                <p className="text-[14px] font-semibold text-navy">{mentor.full_name}</p>
                <p className="text-[12px] text-slate">{mentor.headline || "DataForge mentor"}</p>
                {mentor.email && <a href={`mailto:${mentor.email}`} className="text-[12px] text-teal-dark hover:underline">{mentor.email}</a>}
              </div>
            </div>
          ) : (
            <Empty>A mentor will be assigned to you soon. You can still send requests; they&apos;ll reach the DataForge team.</Empty>
          )}
        </Panel>

        <Panel title="Request a session or ask a question">
          <ActionForm action={requestMentorship} resetOnSuccess>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-[12.5px] has-[:checked]:border-teal has-[:checked]:bg-ice/60">
                <input type="radio" name="kind" value="session" defaultChecked className="accent-[#0E9AA7]" /> <CalendarClock className="h-3.5 w-3.5 text-teal-dark" /> Book a session
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-[12.5px] has-[:checked]:border-teal has-[:checked]:bg-ice/60">
                <input type="radio" name="kind" value="question" className="accent-[#0E9AA7]" /> <MessageCircleQuestion className="h-3.5 w-3.5 text-teal-dark" /> Ask a question
              </label>
            </div>
            <label className="block"><span className="field-label">Subject</span><input name="subject" required placeholder="e.g. Feedback on my Power BI dashboard" className="field" /></label>
            <label className="block"><span className="field-label">Details</span><textarea name="message" rows={4} className="field" placeholder="What would you like help with?" /></label>
            <label className="block"><span className="field-label">Preferred time (sessions)</span><input name="preferred_at" type="datetime-local" className="field" /></label>
            <ActionSubmit>Send to mentor</ActionSubmit>
          </ActionForm>
        </Panel>
      </div>

      <Panel title="Sessions and questions">
        {requests?.length ? (
          <ul className="space-y-3">
            {requests.map((r) => (
              <li key={r.id} className="rounded-xl border border-line p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-medium text-navy">{r.subject}</p>
                    <p className="text-[11.5px] text-muted">{r.kind === "session" ? "Session request" : "Question"} · {dateTime(r.created_at)}</p>
                  </div>
                  <StatePill status={r.status} />
                </div>
                {r.message && <p className="mt-2 whitespace-pre-line text-[12.5px] text-slate">{r.message}</p>}
                {r.scheduled_at && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-ice/70 px-3 py-2 text-[12.5px] text-navy">
                    <CalendarClock className="h-3.5 w-3.5 text-teal-dark" /> {dateTime(r.scheduled_at)}
                    {r.meeting_url && <a href={r.meeting_url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 font-medium text-teal-dark hover:underline"><Video className="h-3.5 w-3.5" /> Join</a>}
                  </div>
                )}
                {r.response && (
                  <div className="mt-3 border-l-2 border-teal pl-3">
                    <p className="text-[11px] text-muted">Mentor&apos;s reply</p>
                    <p className="mt-0.5 whitespace-pre-line text-[12.5px] text-ink">{r.response}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No sessions or questions yet.</Empty>
        )}
        <p className="mt-4 flex items-center gap-1.5 text-[11.5px] text-muted"><Pill tone="neutral" dot={false}>Tip</Pill> Bring a specific project or question to each session to get the most out of it.</p>
      </Panel>
    </div>
  );
}
