import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ClipboardCheck, FolderKanban, Inbox } from "lucide-react";
import { StatusChip } from "@/components/ui/StatusChip";
import { requireAdmin } from "@/lib/auth";
import { applicationStatuses, getProgramme, type ApplicationStatus } from "@/lib/content";
import { Stats } from "@/components/app/ui";
import { money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin overview" };

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[1180px] animate-pulse rounded-2xl bg-mist" />}>
      <AdminOverview />
    </Suspense>
  );
}

async function AdminOverview() {
  await requireAdmin();
  const supabase = await createClient();
  const count = (table: string, filter?: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => {
    const q = base(table);
    return filter ? filter(q) : q;
  };
  function base(table: string) {
    return supabase.from(table).select("*", { count: "exact", head: true });
  }

  const [students, pending, enrolments, toReview, classes, recent, statusRows, toGrade, progressRows, resultRows, paidRows, settings] = await Promise.all([
    count("profiles", (q) => q.eq("role", "student")),
    count("applications", (q) => q.in("status", ["pending", "under_review"])),
    count("enrolments"),
    count("portfolio_projects", (q) => q.eq("status", "submitted")),
    count("live_classes", (q) => q.gte("starts_at", new Date().toISOString())),
    supabase.from("applications").select("id, full_name, programme_slug, status, created_at").order("created_at", { ascending: false }).limit(6),
    supabase.from("applications").select("status"),
    count("submissions", (q) => q.eq("status", "submitted")),
    supabase.from("enrolments").select("student_id, progress"),
    supabase.from("assessment_results").select("overall"),
    supabase.from("payments").select("amount, currency").eq("status", "paid"),
    getSettings(),
  ]);

  const byStatus = new Map<string, number>();
  (statusRows.data ?? []).forEach((r) => byStatus.set(r.status, (byStatus.get(r.status) ?? 0) + 1));
  const total = statusRows.data?.length ?? 0;
  const prog = progressRows.data ?? [];
  const active = new Set(prog.map((e) => e.student_id)).size;
  const completion = prog.length ? Math.round((prog.filter((e) => e.progress >= 100).length / prog.length) * 100) : null;
  const avgProgress = prog.length ? Math.round(prog.reduce((n, e) => n + e.progress, 0) / prog.length) : null;
  const results = resultRows.data ?? [];
  const avgScore = results.length ? Math.round(results.reduce((n, r) => n + r.overall, 0) / results.length) : null;
  const revenue = (paidRows.data ?? []).reduce((n, p) => n + Number(p.amount), 0);

  const stats = [
    { v: students.count ?? 0, l: "Registered students" },
    { v: active, l: "Active students" },
    { v: enrolments.count ?? 0, l: "Total enrolments" },
    { v: completion == null ? "—" : `${completion}%`, l: `Completion rate${avgProgress != null ? ` · avg ${avgProgress}% progress` : ""}` },
    { v: avgScore == null ? "—" : `${avgScore}/100`, l: `Avg assessment score · ${results.length} taken` },
    { v: classes.count ?? 0, l: "Upcoming online classes" },
    ...(settings.payments_enabled ? [{ v: money(revenue), l: "Revenue received" }] : []),
  ];

  return (
    <div className="mx-auto max-w-[1180px] animate-fade-up space-y-6">
      <section className="rounded-3xl bg-navy p-5 text-white sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] tracking-[.18em] text-teal-light">ADMIN PORTAL</p>
            <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Control centre</h1>
          </div>
          <Link className="btn btn-primary" href="/admin/reports">View reports <ArrowRight size={15} /></Link>
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-3">
          {[
            { label: "Applications to review", count: pending.count, href: "/admin/applications", Icon: Inbox },
            { label: "Submissions to grade", count: toGrade.count, href: "/admin/assignments", Icon: ClipboardCheck },
            { label: "Projects to review", count: toReview.count, href: "/admin/projects", Icon: FolderKanban },
          ].map(({ label, count, href, Icon }) => (
            <Link key={href} href={href} className="group rounded-2xl border border-white/10 bg-white/5 p-4 transition-colors hover:bg-white/10">
              <div className="flex items-center gap-3">
                <Icon className="size-5 text-teal-light" />
                <span className="font-display text-2xl font-semibold">{count ?? "—"}</span>
                <ArrowRight className="ml-auto size-4 text-orange transition-transform group-hover:translate-x-1" />
              </div>
              <p className="mt-2 text-[13px] text-white/80">{label}</p>
            </Link>
          ))}
        </div>
      </section>

      <Stats items={stats} />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border border-line p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-navy">Latest applications</h2>
            <Link href="/admin/applications" className="inline-flex items-center gap-1 text-[12px] text-orange-600 hover:underline">Manage <ArrowRight className="h-3 w-3" /></Link>
          </div>
          {recent.data?.length ? (
            <ul className="divide-y divide-line">
              {recent.data.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                  <span>
                    <span className="block text-[13px] font-medium text-navy">{a.full_name}</span>
                    <span className="block text-[11.5px] text-muted">{getProgramme(a.programme_slug)?.short ?? a.programme_slug} · {new Date(a.created_at).toLocaleDateString("en-GB")}</span>
                  </span>
                  <StatusChip status={a.status as ApplicationStatus} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-line py-8 text-center text-[12.5px] text-muted">No applications yet.</p>
          )}
        </section>

        <section className="rounded-2xl border border-line p-6">
          <h2 className="mb-5 text-[13px] font-semibold text-navy">Admissions funnel</h2>
          <div className="space-y-3.5">
            {applicationStatuses.map((s) => {
              const n = byStatus.get(s.key) ?? 0;
              return (
                <div key={s.key}>
                  <div className="flex items-center justify-between text-[12px]"><StatusChip status={s.key} /><span className="text-muted">{n}</span></div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-mist"><div className="h-full rounded-full bg-navy" style={{ width: total ? `${(n / total) * 100}%` : 0 }} /></div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-line p-6">
        <h2 className="text-[13px] font-semibold text-navy">Preparing a new cohort</h2>
        <ol className="mt-4 grid gap-2 text-[12.5px] sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Create the cohort and dates", "/admin/programmes"],
            ["Configure the curriculum", "/admin/courses"],
            ["Review and approve applicants", "/admin/applications"],
            ["Assign students and instructors", "/admin/students"],
            ["Publish the class timetable", "/admin/live-classes"],
            ["Send onboarding announcements", "/admin/notifications"],
            ["Review assignments and projects", "/admin/assignments"],
            ["Issue certificates", "/admin/certificates"],
          ].map(([t, href], i) => (
            <li key={t}>
              <Link href={href} className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-3 transition-colors hover:border-navy">
                <span className="font-mono text-[11px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-ink">{t}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
