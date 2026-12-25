import type { Metadata } from "next";
import { Suspense } from "react";
import { deleteNotification, sendAnnouncement } from "@/app/actions/admin";
import { ActionForm, ActionSubmit, Submit } from "@/components/app/forms";
import { Empty, Page, PageHeader, Panel, Pill, Skeleton } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getCohorts, getPeople, personName } from "@/lib/admin";
import { dateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsAdminPage({ searchParams }: PageProps<"/admin/notifications">) {
  return (
    <Page>
      <PageHeader eyebrow="Admin" title="Announcements" desc="Send an announcement to one cohort, one student or everyone. Automatic notifications (new assignments, grades, certificates…) are listed too." />
      <Suspense fallback={<Skeleton h={640} />}>
        <Notifications searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Notifications({ searchParams }: { searchParams: PageProps<"/admin/notifications">["searchParams"] }) {
  await requireAdmin();
  const raw = (await searchParams).audience;
  const supabase = await createClient();
  const [cohorts, students, { data }] = await Promise.all([
    getCohorts(),
    getPeople("student"),
    supabase.from("notifications").select("id, title, body, link, user_id, cohort_id, sender_id, created_at").order("created_at", { ascending: false }).limit(80),
  ]);
  const audience = typeof raw === "string" ? raw : "all";
  const who = (n: { user_id: string | null; cohort_id: string | null }) =>
    n.cohort_id ? cohorts.find((c) => c.id === n.cohort_id)?.label ?? "Cohort" : n.user_id ? personName(students.find((s) => s.id === n.user_id)) : "Everyone";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
      <Panel title="New announcement" className="lg:sticky lg:top-24 lg:self-start">
        <ActionForm action={sendAnnouncement} resetOnSuccess>
          <label className="block">
            <span className="field-label">Send to</span>
            <select name="audience" defaultValue={audience} className="field">
              <option value="all">Everyone</option>
              <optgroup label="A cohort">{cohorts.map((c) => <option key={c.id} value={`cohort:${c.id}`}>{c.label}</option>)}</optgroup>
              <optgroup label="One student">{students.map((s) => <option key={s.id} value={`user:${s.id}`}>{personName(s)}</option>)}</optgroup>
            </select>
          </label>
          <label className="block"><span className="field-label">Title</span><input name="title" required placeholder="Welcome to Cohort 2" className="field" /></label>
          <label className="block"><span className="field-label">Message</span><textarea name="body" rows={5} className="field" /></label>
          <label className="block"><span className="field-label">Link (optional)</span><input name="link" placeholder="/dashboard/live-classes" className="field" /></label>
          <ActionSubmit className="btn btn-primary">Send announcement</ActionSubmit>
        </ActionForm>
      </Panel>
      <Panel title="Recent">
        {data?.length ? (
          <ul className="divide-y divide-line">
            {data.map((n) => (
              <li key={n.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-navy">{n.title}</p>
                  {n.body && <p className="mt-0.5 line-clamp-2 text-[12px] text-slate">{n.body}</p>}
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                    {dateTime(n.created_at)} <Pill tone={n.cohort_id ? "teal" : n.user_id ? "neutral" : "orange"} dot={false}>{who(n)}</Pill>
                    {n.sender_id ? "Announcement" : "Automatic"}
                  </p>
                </div>
                <form action={deleteNotification}>
                  <input type="hidden" name="id" value={n.id} />
                  <Submit className="text-[11.5px] text-muted hover:text-error" confirm="Delete this notification for everyone?">Delete</Submit>
                </form>
              </li>
            ))}
          </ul>
        ) : <Empty>Nothing sent yet.</Empty>}
      </Panel>
    </div>
  );
}
