"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BadgeCheck, BarChart3, BookOpen, ChevronDown, Code2, Database, GraduationCap,
  Mail, Menu, Route, Sheet, X,
} from "lucide-react";
import { Logo } from "./Logo";

type MenuItem = { href: string; title: string; desc: string; icon: React.ComponentType<{ className?: string }> };
type NavEntry = { label: string; href?: string; items?: MenuItem[] };

const nav: NavEntry[] = [
  {
    label: "Programmes",
    items: [
      { href: "/programmes/data-analytics-professional", title: "Professional Training", desc: "The full zero-to-job-ready track.", icon: GraduationCap },
      { href: "/programmes/excel-for-data-analysis", title: "Excel", desc: "Clean and analyse data.", icon: Sheet },
      { href: "/programmes/sql-fundamentals", title: "SQL", desc: "Extract and query data.", icon: Database },
      { href: "/programmes/power-bi-dashboards", title: "Power BI", desc: "Build dashboards.", icon: BarChart3 },
      { href: "/programmes/python-for-data-analysis", title: "Python", desc: "Advanced analysis with code.", icon: Code2 },
    ],
  },
  { label: "Learning Pathway", href: "/learning-pathway" },
  { label: "Projects", href: "/projects" },
  { label: "Career Centre", href: "/career-centre" },
  {
    label: "Resources",
    items: [
      { href: "/resources", title: "Articles", desc: "Tutorials and career guides.", icon: BookOpen },
      { href: "/verify", title: "Verify a certificate", desc: "Check a DataForge certificate ID.", icon: BadgeCheck },
      { href: "/about", title: "About us", desc: "Our mission and approach.", icon: Route },
      { href: "/contact", title: "Contact", desc: "Talk to our admissions team.", icon: Mail },
    ],
  },
];

export function Header({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menus when the route changes
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(null);
    setMobile(false);
  }

  const enter = (label: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(label);
  };
  const leave = () => {
    closeTimer.current = setTimeout(() => setOpen(null), 120);
  };

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
        scrolled ? "border-line bg-white/80 backdrop-blur-xl" : "border-transparent bg-canvas/60 backdrop-blur-md"
      }`}
    >
      <div className="container-x flex h-[72px] items-center justify-between">
        <div className="w-[200px]">
          <Logo />
        </div>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {nav.map((entry) =>
            entry.items ? (
              <div key={entry.label} className="relative" onMouseEnter={() => enter(entry.label)} onMouseLeave={leave}>
                <button
                  type="button"
                  className={`flex items-center gap-1 rounded-full px-3 py-2 text-[13px] transition-colors ${
                    open === entry.label ? "text-orange-600" : "text-slate hover:text-navy"
                  }`}
                  aria-expanded={open === entry.label}
                  onClick={() => setOpen(open === entry.label ? null : entry.label)}
                >
                  {entry.label}
                  <ChevronDown className={`h-3 w-3 opacity-60 transition-transform duration-200 ${open === entry.label ? "rotate-180" : ""}`} />
                </button>
                <div
                  className={`absolute left-1/2 top-full pt-3 transition-all duration-200 ${
                    open === entry.label ? "visible opacity-100" : "invisible opacity-0"
                  }`}
                  style={{ transform: `translateX(-50%) translateY(${open === entry.label ? 0 : -4}px)` }}
                >
                  <div className="w-[300px] rounded-2xl border border-line bg-white p-2 shadow-[0_20px_50px_-20px_rgba(11,31,58,0.25)]">
                    {entry.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-mist"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-white">
                          <item.icon className="h-3.5 w-3.5 text-slate" />
                        </span>
                        <span>
                          <span className="block text-[13px] font-medium text-navy">{item.title}</span>
                          <span className="block text-[11.5px] leading-snug text-muted">{item.desc}</span>
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <Link
                key={entry.label}
                href={entry.href!}
                className={`rounded-full px-3 py-2 text-[13px] transition-colors ${
                  pathname === entry.href ? "text-navy" : "text-slate hover:text-navy"
                }`}
              >
                {entry.label}
              </Link>
            ),
          )}
        </nav>

        <div className="hidden w-[200px] items-center justify-end gap-2 lg:flex">
          {signedIn ? <Link href="/dashboard/programmes" className="btn btn-primary">My programmes</Link> : <>
            <Link href="/login" className="btn btn-ghost">Log in</Link>
            <Link href="/enrol" className="btn btn-primary">Enrol now</Link>
          </>}
        </div>

        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white lg:hidden"
          onClick={() => setMobile(!mobile)}
          aria-label={mobile ? "Close menu" : "Open menu"}
        >
          {mobile ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobile && (
        <div className="border-t border-line bg-white lg:hidden">
          <div className="container-x max-h-[75vh] overflow-y-auto py-4">
            {nav.map((entry) =>
              entry.items ? (
                <div key={entry.label} className="py-2">
                  <p className="eyebrow mb-1 !text-[10px]">{entry.label}</p>
                  {entry.items.map((item) => (
                    <Link key={item.href} href={item.href} className="block py-1.5 text-[14px] text-navy">
                      {item.title}
                    </Link>
                  ))}
                </div>
              ) : (
                <Link key={entry.label} href={entry.href!} className="block py-2 text-[14px] text-navy">
                  {entry.label}
                </Link>
              ),
            )}
            <div className="mt-4 flex gap-2">
              {signedIn ? <Link href="/dashboard/programmes" className="btn btn-primary flex-1">My programmes</Link> : <>
                <Link href="/login" className="btn btn-outline flex-1">Log in</Link>
                <Link href="/enrol" className="btn btn-primary flex-1">Enrol now</Link>
              </>}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}


/** Static shell shown while the header (which reads the URL) streams in on dynamic routes. */
export function HeaderFallback() {
  return (
    <header className="sticky top-0 z-50 border-b border-transparent bg-canvas/60 backdrop-blur-md">
      <div className="container-x flex h-[72px] items-center justify-between">
        <Logo />
        <span className="hidden h-10 w-36 rounded-xl bg-mist lg:block" />
      </div>
    </header>
  );
}
