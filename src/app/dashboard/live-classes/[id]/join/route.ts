import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Records attendance, then sends the student to the meeting link. */
export async function GET(request: NextRequest, ctx: RouteContext<"/dashboard/live-classes/[id]/join">) {
  const { id } = await ctx.params;
  const back = new URL("/dashboard/live-classes", request.url);
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.redirect(back);

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.redirect(new URL("/login", request.url));

  // RLS only returns the class if the student is in its cohort
  const { data: cls } = await supabase.from("live_classes").select("meeting_url, starts_at, duration_min").eq("id", id).maybeSingle();
  if (!cls?.meeting_url) return NextResponse.redirect(back);

  // Count attendance from 15 minutes before the start until the end
  const start = new Date(cls.starts_at).getTime();
  const now = Date.now();
  if (now >= start - 15 * 60e3 && now <= start + (cls.duration_min ?? 60) * 60e3) {
    await supabase.from("attendance").upsert({ live_class_id: id, student_id: auth.user.id }, { ignoreDuplicates: true });
  }
  return NextResponse.redirect(cls.meeting_url);
}
