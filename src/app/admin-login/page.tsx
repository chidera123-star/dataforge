import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Suspense } from "react";
import { Logo } from "@/components/site/Logo";
import { AdminLoginForm } from "./form";

export const metadata = { title: "Admin sign-in", robots: { index: false } };

export default function AdminLogin() {
  return (
    <main className="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-navy px-5 py-12">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_bottom_left,#105163,transparent_60%),radial-gradient(ellipse_at_top_right,#20385a,transparent_55%)]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(#ffffff20_1px,transparent_1px)] bg-size-[24px_24px]" />
      <div className="w-full max-w-[920px] overflow-hidden rounded-3xl shadow-2xl md:grid md:grid-cols-[1fr_1.1fr]">
        <section className="relative flex flex-col justify-between overflow-hidden bg-navy p-6 text-white md:p-11">
          <Logo dark />
          <div className="my-16 hidden md:block">
            <p className="mb-4 font-mono text-[11px] tracking-[.18em] text-teal-light">ADMIN PORTAL</p>
            <h2 className="font-display text-5xl font-semibold tracking-tight">Control <span className="font-serif font-normal italic text-orange">centre.</span></h2>
            <p className="mt-4 max-w-64 text-sm leading-6 text-white/70">Review applications, manage cohorts and track student progress.</p>
          </div>
          <div aria-hidden="true" className="-mx-11 -mb-11 hidden h-32 items-end gap-2 md:flex">
            {[24,35,29,48,52,39,55,70,60,78,90,74,88,100].map((height,i) => (
              <div key={i} style={{ height: height + "%" }} className={`flex-1 rounded-t-md ${i === 12 ? "bg-orange" : i%2 ? "bg-teal/65" : "bg-teal-light/40"}`} />
            ))}
          </div>
        </section>
        <section className="bg-white px-6 py-10 sm:p-12">
          <ShieldCheck className="mb-5 size-8 text-teal-dark" />
          <h1 className="font-display text-3xl font-semibold tracking-tight text-navy">Admin sign-in</h1>
          <p className="mt-2 mb-7 text-sm text-slate">Use your administrator credentials.</p>
          <Suspense fallback={<div className="h-56" />}><AdminLoginForm /></Suspense>
          <p className="mt-7 text-center text-xs text-slate">Here to learn? <Link href="/login" className="font-semibold text-teal-dark hover:underline">Student login</Link></p>
        </section>
      </div>
    </main>
  );
}
