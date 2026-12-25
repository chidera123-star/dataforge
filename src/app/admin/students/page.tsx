import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar, Page, PageHeader, Pill, Progress, Skeleton, Table, TableEmpty, Td } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getCohorts } from "@/lib/admin";
import { dateShort } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Students" };

export default function StudentsPage({ searchParams }: PageProps<"/admin/students">) {
  return (
    <Page>
      <PageHeader eyebrow="Admin" title="Students" desc="Student records and accounts. Open a student to enrol them, assign a mentor, verify career milestones or change their role." />
      <Suspense fallback={<Skeleton h={520} />}>
        <Students searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

const ROLE_TABS = [
  { key: "student", label: "Students" },
  { key: "instructor", label: "Instructors" },
  { key: "mentor", label: "Mentors" },
  { key: "admin", label: "Admins" },
  { key: "all", label: "Everyone" },
];

async function Students({ searchParams }: { searchParams: PageProps<"/admin/students">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const pick = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const q = pick("q").trim().slice(0, 80);
  const role = ROLE_TABS.some((r) => r.key === pick("role")) ? pick("role") : "student";
  const cohort = pick("cohort");

  const supabase = await createClient();
  const cohorts = await getCohorts();
  let query = supabase
    .from("profiles")
    .select("id, full_name, email, phone, role, avatar_url, created_at, enrolments(progress, cohort_id)")
    .order("created_at", { ascending: false })
    .limit(300);
  if (role !== "all") query = query.eq("role", role);
  if (q) {
    const safe = q.replace(/[%_,()]/g, " ");
    query = query.or(`full_name.ilike.%${safe}%,email.ilike.%${safe}%`);
  }
  const { data } = await query;
  type E = { progress: number; cohort_id: string };
  const rows = (data ?? []).filter((p) => !cohort || ((p.enrolments ?? []) as E[]).some((e) => e.cohort_id === cohort));
  const href = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ ...(q && { q }), role, ...(cohort && { cohort }), ...patch });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    return `/admin/students?${p}`;
  };

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav className="flex flex-wrap gap-1.5">
          {ROLE_TABS.map((t) => (
            <Link key={t.key} href={href({ role: t.key })} className={`rounded-full px-3 py-1.5 text-[12px] ${role === t.key ? "bg-navy text-white" : "border border-line text-slate hover:border-navy"}`}>{t.label}</Link>
          ))}
        </nav>
        <Form action="/admin/students" className="flex gap-2">
          <input type="hidden" name="role" value={role} />
          <input name="q" defaultValue={q} placeholder="Name or email" className="field !h-9 !w-[200px]" />
          <select name="cohort" defaultValue={cohort} className="field !h-9 !w-[220px]">
            <option value="">All cohorts</option>
            {cohorts.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <button className="btn btn-dark !h-9">Filter</button>
        </Form>
      </div>

      <Table head={["Name", "Role", "Cohorts", "Progress", "Joined"]} empty={!rows.length && <TableEmpty>No one matches these filters.</TableEmpty>}>
        {rows.map((p) => {
          const ens = (p.enrolments ?? []) as E[];
          const avg = ens.length ? Math.round(ens.reduce((n, e) => n + e.progress, 0) / ens.length) : null;
          return (
            <tr key={p.id} className="hover:bg-mist/50">
              <Td>
                <Link href={`/admin/students/${p.id}`} className="flex items-center gap-3">
                  <Avatar name={p.full_name || p.email} url={p.avatar_url} size={32} />
                  <span>
                    <span className="block font-medium text-navy hover:underline">{p.full_name || "No name"}</span>
                    <span className="block text-[11.5px] text-muted">{p.email}</span>
                  </span>
                </Link>
              </Td>
              <Td><Pill tone={p.role === "admin" ? "orange" : p.role === "student" ? "teal" : "royal"}>{p.role}</Pill></Td>
              <Td className="text-slate">{ens.map((e) => cohorts.find((c) => c.id === e.cohort_id)?.label).filter(Boolean).join(", ") || "—"}</Td>
              <Td>{avg == null ? <span className="text-muted">—</span> : <div className="flex w-[120px] items-center gap-2"><Progress value={avg} className="flex-1" /><span className="text-[11.5px] text-muted">{avg}%</span></div>}</Td>
              <Td className="text-slate">{dateShort(p.created_at)}</Td>
            </tr>
          );
        })}
      </Table>
      <p className="text-[11.5px] text-muted">{rows.length} {rows.length === 1 ? "person" : "people"}{rows.length === 300 ? " (showing the latest 300; search to narrow down)" : ""}</p>
    </>
  );
}
