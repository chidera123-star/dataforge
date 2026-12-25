import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { setPortfolioApproval } from "@/app/actions/admin";
import { Submit } from "@/components/app/forms";
import { Avatar, Page, PageHeader, Pill, Skeleton, Table, TableEmpty, Td } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Portfolios" };

export default function PortfoliosPage() {
  return (
    <Page>
      <PageHeader eyebrow="Admin" title="Portfolios" desc="Approve a student's public portfolio before its link goes live. Only instructor-verified projects ever appear on it." />
      <Suspense fallback={<Skeleton h={520} />}>
        <Portfolios />
      </Suspense>
    </Page>
  );
}

async function Portfolios() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: people }, { data: verified }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, username, headline, bio, avatar_url, portfolio_approved, discoverable").eq("role", "student").not("username", "is", null).order("portfolio_approved").order("full_name"),
    supabase.from("portfolio_projects").select("student_id").eq("verified", true),
  ]);
  const count = new Map<string, number>();
  (verified ?? []).forEach((v) => count.set(v.student_id, (count.get(v.student_id) ?? 0) + 1));

  return (
    <>
      <Table head={["Student", "Link", "Profile", "Verified projects", "Status", ""]} empty={!people?.length && <TableEmpty>No student has chosen a portfolio username yet.</TableEmpty>}>
        {(people ?? []).map((p) => {
          const ready = Boolean(p.headline && p.bio);
          return (
            <tr key={p.id} className="hover:bg-mist/50">
              <Td>
                <Link href={`/admin/students/${p.id}`} className="flex items-center gap-2.5">
                  <Avatar name={p.full_name || p.email} url={p.avatar_url} size={30} />
                  <span className="font-medium text-navy hover:underline">{p.full_name || p.email}</span>
                </Link>
              </Td>
              <Td>
                <Link href={`/portfolio/${p.username}`} target="_blank" className="inline-flex items-center gap-1 font-mono text-[11.5px] text-teal-dark hover:underline">/portfolio/{p.username} <ExternalLink className="h-3 w-3" /></Link>
                <span className="mt-0.5 block text-[11px] text-muted">{p.portfolio_approved ? "" : "Preview works once approved"}</span>
              </Td>
              <Td>{ready ? <Pill tone="teal">Complete</Pill> : <Pill tone="warning">Missing headline or intro</Pill>}</Td>
              <Td className="text-slate">{count.get(p.id) ?? 0}</Td>
              <Td>
                <span className="flex flex-wrap gap-1.5">
                  {p.portfolio_approved ? <Pill tone="success">Live</Pill> : <Pill>Not approved</Pill>}
                  {p.discoverable && <Pill tone="royal">Open to employers</Pill>}
                </span>
              </Td>
              <Td>
                <form action={setPortfolioApproval}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="approved" value={p.portfolio_approved ? "0" : "1"} />
                  <Submit className={p.portfolio_approved ? "btn btn-outline !h-8 !px-3 !text-[12px]" : "btn btn-dark !h-8 !px-3 !text-[12px]"}>{p.portfolio_approved ? "Unpublish" : "Approve"}</Submit>
                </form>
              </Td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
