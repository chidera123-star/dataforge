"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, MessageCircle, X } from "lucide-react";

const quick = [
  { href: "/programmes", label: "Which programme is right for me?" },
  { href: "/learning-pathway", label: "How does the learning pathway work?" },
  { href: "/enrol", label: "How do I apply?" },
  { href: "/contact", label: "Talk to admissions" },
];

export function HelpBubble() {
  const [teaser, setTeaser] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem("df-teaser-dismissed")) return;
    const t = setTimeout(() => setTeaser(true), 4000);
    return () => clearTimeout(t);
  }, []);

  const dismiss = () => {
    setTeaser(false);
    sessionStorage.setItem("df-teaser-dismissed", "1");
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
      {open && (
        <div className="w-[290px] origin-bottom-right animate-fade-up overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-20px_rgba(11,31,58,0.35)]">
          <div className="bg-navy px-5 py-4">
            <p className="text-[13px] font-medium text-white">Hi there 👋</p>
            <p className="mt-0.5 text-[12px] text-white/60">Questions about starting with DataForge?</p>
          </div>
          <ul className="p-2">
            {quick.map((q) => (
              <li key={q.href}>
                <Link
                  href={q.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-[12.5px] text-ink transition-colors hover:bg-mist"
                >
                  {q.label}
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {teaser && !open && (
        <div className="flex animate-fade-up items-center gap-2 rounded-xl border border-line bg-white py-2.5 pl-4 pr-2 text-[13px] shadow-[0_10px_30px_-12px_rgba(11,31,58,0.25)]">
          <span>Hi there 👋</span>
          <button type="button" onClick={() => { setOpen(true); dismiss(); }} className="text-teal-dark hover:underline">
            Need a hand?
          </button>
          <button type="button" onClick={dismiss} className="ml-1 p-1 text-muted hover:text-navy" aria-label="Dismiss">
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => { setOpen(!open); dismiss(); }}
        className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-gradient-to-br from-orange to-orange-600 text-navy shadow-[0_12px_30px_-8px_rgba(242,107,33,0.6)] transition-transform hover:scale-105 active:scale-95"
        aria-label={open ? "Close help" : "Open help"}
        aria-expanded={open}
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" fill="currentColor" />}
      </button>
    </div>
  );
}
