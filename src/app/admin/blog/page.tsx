import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PostForm } from "@/components/app/PostForm";
import { Page, PageHeader, Panel, Pill, Skeleton, Table, TableEmpty, Td } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { dateShort } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Blog" };

export default function BlogAdminPage() {
  return (
    <Page>
      <PageHeader eyebrow="Admin" title="Blog" desc="Publish tutorials and career guides on the public Resources page." action={<Link href="/resources" target="_blank" className="btn btn-outline">View Resources page</Link>} />
      <Suspense fallback={<Skeleton h={520} />}>
        <Posts />
      </Suspense>
    </Page>
  );
}

async function Posts() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select("id, title, slug, tag, is_published, published_at, updated_at").order("updated_at", { ascending: false });
  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <Table head={["Article", "Tag", "Status", "Updated"]} minWidth={520} empty={!data?.length && <TableEmpty>No articles yet. Until you publish some, the Resources page shows &ldquo;coming soon&rdquo; placeholders.</TableEmpty>}>
        {(data ?? []).map((p) => (
          <tr key={p.id} className="hover:bg-mist/50">
            <Td><Link href={`/admin/blog/${p.id}`} className="font-medium text-navy hover:underline">{p.title}</Link><span className="block font-mono text-[11px] text-muted">/resources/{p.slug}</span></Td>
            <Td className="text-slate">{p.tag ?? "—"}</Td>
            <Td>{p.is_published ? <Pill tone="success">Published</Pill> : <Pill>Draft</Pill>}</Td>
            <Td className="text-slate">{dateShort(p.updated_at)}</Td>
          </tr>
        ))}
      </Table>
      <Panel title="New article" className="lg:self-start"><PostForm /></Panel>
    </div>
  );
}
