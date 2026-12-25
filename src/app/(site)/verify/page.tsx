import type { Metadata } from "next";
import { Suspense } from "react";
import { BadgeCheck, ShieldAlert } from "lucide-react";
import { createPublicClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/data";

export const metadata: Metadata = { title: "Verify a certificate" };

export default function VerifyPage({ searchParams }: PageProps<"/verify">) {
  return (
    <section className="container-x max-w-[720px] py-20 text-center lg:py-28">
      <p className="eyebrow">Certificate verification</p>
      <h1 className="display mt-5 text-[44px] sm:text-[58px]">Verify a <span className="accent">certificate.</span></h1>
      <p className="mx-auto mt-5 max-w-[440px] text-[14px] text-slate">
        Enter the unique certificate ID printed on a DataForge certificate, or scan its QR code.
      </p>
      <Suspense fallback={<div className="mx-auto mt-10 h-[52px] max-w-[460px] animate-pulse rounded-full bg-mist" />}>
        <VerifyResult searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function VerifyResult({ searchParams }: { searchParams: PageProps<"/verify">["searchParams"] }) {
  const raw = (await searchParams).code;
  const code = (Array.isArray(raw) ? raw[0] : raw)?.trim().toUpperCase().slice(0, 40) ?? "";

  let result: { code: string; student_name: string; programme_title: string; issued_on: string; revoked: boolean } | null = null;
  let checked = false;
  let unavailable = false;
  if (code) {
    const supabase = createPublicClient();
    if (!supabase) unavailable = true;
    else {
      const { data, error } = await supabase.rpc("verify_certificate", { cert_code: code });
      if (error) unavailable = true;
      result = Array.isArray(data) && data.length ? data[0] : null;
      checked = true;
    }
  }

  return (
    <>
      <form className="mx-auto mt-10 flex max-w-[460px] gap-2 rounded-full border border-line bg-white p-1.5 shadow-[0_10px_30px_-20px_rgba(11,31,58,0.3)]">
        <input
          name="code"
          defaultValue={code}
          placeholder="e.g. 7F3A9C21BD"
          aria-label="Certificate ID"
          className="min-w-0 flex-1 bg-transparent px-4 font-mono text-[13px] uppercase tracking-wider outline-none placeholder:normal-case placeholder:tracking-normal"
        />
        <button className="btn btn-dark">Verify</button>
      </form>

      {unavailable && <p className="mt-8 text-[13px] text-muted">Verification is temporarily unavailable. Please try again later.</p>}

      {checked && !unavailable && (
        <div className="mx-auto mt-10 max-w-[460px] animate-fade-up text-left">
          {result && !result.revoked ? (
            <div className="card border-success/30 p-7">
              <div className="flex items-center gap-2 text-success"><BadgeCheck className="h-5 w-5" /><span className="text-[13px] font-semibold">Valid certificate</span></div>
              <dl className="mt-5 divide-y divide-line text-[13px]">
                {[["Awarded to", result.student_name], ["Programme", result.programme_title], ["Issued", formatDate(result.issued_on) ?? ""], ["Certificate ID", result.code]].map(([k, v]) => (
                  <div key={k} className="flex justify-between py-2.5"><dt className="text-muted">{k}</dt><dd className="font-medium text-navy">{v}</dd></div>
                ))}
              </dl>
            </div>
          ) : (
            <div className="card border-error/25 p-7">
              <div className="flex items-center gap-2 text-error"><ShieldAlert className="h-5 w-5" /><span className="text-[13px] font-semibold">{result?.revoked ? "This certificate has been revoked" : "No certificate found"}</span></div>
              <p className="mt-3 text-[13px] text-slate">Check the ID and try again. IDs are 10 characters, letters and numbers.</p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
