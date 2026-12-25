import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Bell, Search } from "lucide-react";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

async function UnreadDot() {
  const v = await getViewer();
  const supabase = await createClient();
  const [{ data }, { data: reads }] = await Promise.all([
    supabase.from("notifications").select("id, user_id, cohort_id").order("created_at", { ascending: false }).limit(50),
    supabase.from("notification_reads").select("notification_id").eq("user_id", v.id),
  ]);
  const read = new Set((reads ?? []).map((r) => r.notification_id));
  const unread = (data ?? []).filter((n) => !read.has(n.id) && (v.role !== "admin" || n.user_id === v.id || (!n.user_id && !n.cohort_id))).length;
  return unread ? <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-orange ring-2 ring-white" aria-label={`${unread} unread`} /> : null;
}

async function Avatar({ settingsHref }: { settingsHref: string }) {
  const v = await getViewer();
  return (
    <Link href={settingsHref} className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-3 transition-colors hover:bg-mist">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange text-[11px] font-semibold text-navy">{v.initials}</span>
      <span className="hidden text-left sm:block">
        <span className="block text-[12.5px] font-medium leading-tight text-navy">{v.fullName}</span>
        <span className="block text-[11px] capitalize leading-tight text-muted">{v.role}</span>
      </span>
    </Link>
  );
}

export function Topbar({
  settingsHref, placeholder, searchHref, notificationsHref = "/dashboard/notifications",
}: { settingsHref: string; placeholder: string; searchHref: string; notificationsHref?: string }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-white/85 px-6 backdrop-blur-xl lg:px-10">
      <Form action={searchHref} className="flex w-full max-w-[340px] items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-[12.5px] text-muted focus-within:border-teal">
        <Search className="h-3.5 w-3.5" />
        <input name="q" placeholder={placeholder} aria-label="Search" className="w-full bg-transparent text-ink outline-none placeholder:text-muted" />
      </Form>
      <div className="flex items-center gap-3">
        <Link href={notificationsHref} className="relative flex h-9 w-9 items-center justify-center rounded-full text-slate hover:bg-mist" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          <Suspense><UnreadDot /></Suspense>
        </Link>
        <Suspense fallback={<span className="h-8 w-32 animate-pulse rounded-full bg-mist" />}>
          <Avatar settingsHref={settingsHref} />
        </Suspense>
      </div>
    </header>
  );
}
