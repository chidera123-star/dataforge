import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of service" };

export default function Page() {
  return (
    <section className="container-x max-w-[720px] py-24">
      <p className="eyebrow">Legal</p>
      <h1 className="display mt-5 text-[46px]">Terms of service</h1>
      <p className="mt-8 text-[14px] leading-relaxed text-slate">
        This page is a placeholder. DataForge Analytics Limited should publish its reviewed terms of service, covering enrolment, fees, refunds and acceptable use, here before launch.
      </p>
    </section>
  );
}
