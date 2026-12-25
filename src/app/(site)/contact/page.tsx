import type { Metadata } from "next";
import { Suspense } from "react";
import { Clock, Mail, MessageCircle } from "lucide-react";
import { ContactForm } from "@/components/forms/ContactForm";

export const metadata: Metadata = { title: "Contact" };

const channels = [
  { icon: Mail, title: "Email", body: "hello@dataforge.com", href: "mailto:hello@dataforge.com" },
  { icon: MessageCircle, title: "WhatsApp", body: "Chat with admissions", href: "https://wa.me/" },
  { icon: Clock, title: "Hours", body: "Mon to Fri, 9am to 6pm WAT" },
];

export default function ContactPage() {
  return (
    <section className="container-x grid gap-14 py-20 lg:grid-cols-[1fr_1.2fr] lg:py-24">
      <div>
        <p className="eyebrow">Contact</p>
        <h1 className="display mt-5 text-[46px] sm:text-[60px]">Let&apos;s <span className="accent">talk.</span></h1>
        <p className="mt-6 max-w-[400px] text-[14.5px] leading-relaxed text-slate">
          Questions about programmes, fees, cohorts or employer partnerships? Our admissions team will help.
        </p>
        <div className="mt-10 space-y-3">
          {channels.map((c) => {
            const inner = (
              <>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white"><c.icon className="h-4 w-4 text-teal-dark" /></span>
                <span><span className="block text-[13px] font-medium text-navy">{c.title}</span><span className="block text-[12.5px] text-slate">{c.body}</span></span>
              </>
            );
            return c.href ? (
              <a key={c.title} href={c.href} className="flex items-center gap-4 rounded-xl p-2 -ml-2 transition-colors hover:bg-white">{inner}</a>
            ) : (
              <div key={c.title} className="flex items-center gap-4 p-2 -ml-2">{inner}</div>
            );
          })}
        </div>
      </div>
      <Suspense fallback={<div className="card h-[460px] animate-pulse" />}>
        <ContactForm />
      </Suspense>
    </section>
  );
}
