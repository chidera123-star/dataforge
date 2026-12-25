import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { Certificate } from "@/components/app/Certificate";
import { PrintButton } from "@/components/app/PrintButton";
import { Skeleton } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Certificate" };

export default function CertificatePage({ params }: PageProps<"/dashboard/certificates/[code]">) {
  return (
    <div className="mx-auto max-w-[1000px] space-y-6">
      <Suspense fallback={<Skeleton h={640} />}>
        <View params={params} />
      </Suspense>
    </div>
  );
}

async function View({ params }: { params: PageProps<"/dashboard/certificates/[code]">["params"] }) {
  const { code } = await params;
  const viewer = await getViewer();
  const supabase = await createClient();
  const { data: c } = await supabase
    .from("certificates")
    .select("code, student_name, programme_title, issued_on, revoked")
    .eq("code", code.toUpperCase().slice(0, 40))
    .eq("student_id", viewer.id)
    .maybeSingle();
  if (!c) notFound();

  return (
    <>
      <div className="flex items-center justify-between print:hidden">
        <Link href="/dashboard/certificates" className="inline-flex items-center gap-1 text-[12px] text-muted hover:text-navy"><ArrowLeft className="h-3 w-3" /> Certificates</Link>
        <div className="flex gap-2">
          <Link href={`/verify?code=${c.code}`} target="_blank" className="btn btn-outline">Verification page</Link>
          <PrintButton />
        </div>
      </div>
      <Certificate code={c.code} studentName={c.student_name} programmeTitle={c.programme_title} issuedOn={c.issued_on} revoked={c.revoked} />
    </>
  );
}
