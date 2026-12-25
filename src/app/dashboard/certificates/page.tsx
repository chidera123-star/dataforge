import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Award, CheckCircle2, Circle } from "lucide-react";
import { Empty, Page, PageHeader, Panel, Skeleton } from "@/components/app/ui";
import { getViewer } from "@/lib/auth";
import { dateShort } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { getEnrolments } from "@/lib/student";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Certificates" };

export default function CertificatesPage() {
  return (
    <Page>
      <PageHeader eyebrow="Certificates" title="Certificates" desc="Each certificate has a unique ID and QR code that employers can verify on our website." />
      <Suspense fallback={<Skeleton h={420} />}>
        <Certificates />
      </Suspense>
    </Page>
  );
}

async function Certificates() {
  const viewer = await getViewer();
  const supabase = await createClient();
  const [{ data: certs }, enrolments, settings] = await Promise.all([
    supabase.from("certificates").select("code, programme_title, issued_on, revoked").eq("student_id", viewer.id).order("issued_on", { ascending: false }),
    getEnrolments(viewer.id),
    getSettings(),
  ]);

  const certified = new Set((certs ?? []).map((c) => c.programme_title));
  const inProgress = enrolments.filter((e) => !certified.has(e.programme.title));

  return (
    <>
      {certs?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {certs.map((c) => (
            <Link key={c.code} href={`/dashboard/certificates/${c.code}`} className="group rounded-2xl border border-line bg-white p-6 transition-colors hover:border-teal">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Award className="h-5 w-5" /></span>
              <p className="mt-4 text-[14px] font-semibold text-navy">{c.programme_title}</p>
              <p className="text-[12px] text-muted">Issued {dateShort(c.issued_on)}{c.revoked ? " · revoked" : ""}</p>
              <p className="mt-4 flex items-center justify-between border-t border-line pt-4 text-[12px]">
                <span className="font-mono tracking-wider text-slate">{c.code}</span>
                <span className="flex items-center gap-1 font-medium text-teal-dark">View <ArrowRight className="h-3 w-3" /></span>
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <Empty>You haven&apos;t earned a certificate yet. Complete your programme requirements and DataForge will issue it here.</Empty>
      )}

      {inProgress.length > 0 && (
        <Panel title="Completion requirements">
          <p className="mb-4 text-[12.5px] text-slate">Certificates are issued to eligible students once these are met:</p>
          {inProgress.map((e) => (
            <div key={e.id} className="mb-4 last:mb-0">
              <p className="text-[13px] font-medium text-navy">{e.programme.title}</p>
              <ul className="mt-2 grid gap-1.5 text-[12.5px] sm:grid-cols-2">
                <li className="flex items-center gap-2 text-ink">
                  {e.progress >= 100 ? <CheckCircle2 className="h-3.5 w-3.5 text-teal" /> : <Circle className="h-3.5 w-3.5 text-line" />}
                  Complete required lessons ({e.progress}%)
                </li>
                {[
                  `Pass assessments (pass mark ${settings.assessment_pass_mark})`,
                  "Submit required assignments",
                  "Complete the capstone project",
                  `Attend at least ${settings.attendance_required_pct}% of live classes`,
                ].map((t) => (
                  <li key={t} className="flex items-center gap-2 text-ink"><span className="mx-1 h-1.5 w-1.5 rounded-full bg-muted" /> {t}</li>
                ))}
              </ul>
            </div>
          ))}
        </Panel>
      )}
    </>
  );
}
