import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Bell, Megaphone } from "lucide-react";
import { markNotificationsRead } from "@/app/actions/student";
import { Submit } from "@/components/app/forms";
import { Empty, Page, PageHeader, Skeleton } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <Page narrow>
      <Suspense fallback={<Skeleton h={480} />}>
        <Notifications />
      </Suspense>
    </Page>
  );
}

async function Notifications() {
  const viewer = await getViewer();
  const supabase = await createClient();
  const [{ data }, { data: reads }, settings] = await Promise.all([
    supabase.from("notifications").select("id, title, body, link, user_id, cohort_id, created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("notification_reads").select("notification_id").eq("user_id", viewer.id),
    getSettings(),
  ]);
  const read = new Set((reads ?? []).map((r) => r.notification_id));
  // Admins can read every notification; show them only their own and broadcasts here
  const items = (data ?? []).filter((n) => viewer.role !== "admin" || n.user_id === viewer.id || (!n.user_id && !n.cohort_id));
  const unread = items.filter((n) => !read.has(n.id));

  return (
    <>
      <PageHeader
        eyebrow="Notifications"
        title="Notifications"
        desc="Announcements from your cohort and updates on your work."
        action={unread.length > 0 && (
          <form action={markNotificationsRead}>
            <input type="hidden" name="ids" value={unread.map((n) => n.id).join(",")} />
            <Submit className="btn btn-outline">Mark all as read</Submit>
          </form>
        )}
      />
      {settings.whatsapp_link && (
        <a href={settings.whatsapp_link} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white px-6 py-4 text-[12.5px] hover:border-teal">
          <span><span className="block font-medium text-navy">Join the DataForge WhatsApp community</span><span className="text-slate">Class reminders and quick updates from your cohort.</span></span>
          <span className="font-medium text-teal-dark">Join</span>
        </a>
      )}
      {items.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {items.map((n) => {
            const isNew = !read.has(n.id);
            const Icon = n.user_id ? Bell : Megaphone;
            const body = (
              <div className="flex gap-4 px-6 py-4">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${isNew ? "bg-teal text-white" : "bg-mist text-muted"}`}><Icon className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className={`text-[13px] ${isNew ? "font-semibold text-navy" : "font-medium text-ink"}`}>{n.title}</p>
                  {n.body && <p className="mt-0.5 whitespace-pre-line text-[12.5px] text-slate">{n.body}</p>}
                  <p className="mt-1 text-[11px] text-muted">{dateTime(n.created_at)}{n.user_id ? "" : " · Announcement"}</p>
                </div>
                {isNew && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-orange" aria-label="Unread" />}
              </div>
            );
            return <li key={n.id}>{n.link ? <Link href={n.link} className="block transition-colors hover:bg-mist/60">{body}</Link> : body}</li>;
          })}
        </ul>
      ) : (
        <Empty>You&apos;re all caught up. Announcements and updates will appear here.</Empty>
      )}
    </>
  );
}
