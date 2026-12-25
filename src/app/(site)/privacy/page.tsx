import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy policy" };

export default function Page() {
  return (
    <section className="container-x max-w-[720px] py-24">
      <p className="eyebrow">Legal</p>
      <h1 className="display mt-5 text-[46px]">Privacy policy</h1>
      <p className="mt-8 text-[14px] leading-relaxed text-slate">
        This page is a placeholder. DataForge Analytics Limited should publish its reviewed privacy policy, covering how applicant and student data is collected, stored and used, here before launch.
      </p>
    </section>
  );
}
