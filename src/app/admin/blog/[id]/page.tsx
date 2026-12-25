import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deletePost } from "@/app/actions/admin";
import { PostForm } from "@/components/app/PostForm";
import { Submit } from "@/components/app/forms";
import { Page, PageHeader, Panel, Skeleton } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit article" };

export default function PostEditPage({ params }: PageProps<"/admin/blog/[id]">) {
  return (
    <Page narrow>
      <Suspense fallback={<Skeleton h={720} />}>
        <Edit params={params} />
      </Suspense>
    </Page>
  );
}

async function Edit({ params }: { params: PageProps<"/admin/blog/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: p } = await supabase.from("posts").select("*").eq("id", id).maybeSingle();
  if (!p) notFound();
  return (
    <>
      <PageHeader
        eyebrow="Article"
        back={{ href: "/admin/blog", label: "Blog" }}
        title={p.title}
        action={p.is_published && <Link href={`/resources/${p.slug}`} target="_blank" className="btn btn-outline">View live</Link>}
      />
      <Panel><PostForm p={p} /></Panel>
      <form action={deletePost}>
        <input type="hidden" name="id" value={p.id} />
        <Submit className="text-[12px] text-error hover:underline" confirm="Delete this article?">Delete article</Submit>
      </form>
    </>
  );
}
