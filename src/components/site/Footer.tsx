import Link from "next/link";
import { Mail } from "lucide-react";
import { Logo, LogoMark } from "./Logo";

const columns = [
  {
    title: "Programmes",
    links: [
      { href: "/programmes/data-analytics-professional", label: "Professional Training" },
      { href: "/programmes/excel-for-data-analysis", label: "Excel" },
      { href: "/programmes/sql-fundamentals", label: "SQL" },
      { href: "/programmes/power-bi-dashboards", label: "Power BI" },
      { href: "/programmes/python-for-data-analysis", label: "Python" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/learning-pathway", label: "Learning pathway" },
      { href: "/projects", label: "Projects" },
      { href: "/career-centre", label: "Career centre" },
      { href: "/resources", label: "Resources" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/contact", label: "Contact" },
      { href: "/enrol", label: "Enrol now" },
      { href: "/login", label: "Student login" },
    ],
  },
  {
    title: "Trust",
    links: [
      { href: "/verify", label: "Verify a certificate" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of service" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-line bg-white">
      <div className="container-x pt-20">
        <div className="grid gap-12 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Logo />
            <p className="mt-5 max-w-[260px] text-[13px] leading-relaxed text-muted">
              Data analytics training, from zero to job-ready. 100% online.
            </p>
            <div className="mt-6 flex gap-2">
              <a
                href="mailto:hello@dataforge.com"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-slate transition-colors hover:border-navy hover:text-navy"
                aria-label="Email DataForge"
              >
                <Mail className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://www.linkedin.com"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-[11px] font-semibold text-slate transition-colors hover:border-navy hover:text-navy"
                aria-label="DataForge on LinkedIn"
              >
                in
              </a>
              <a
                href="https://x.com"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-[12px] font-semibold text-slate transition-colors hover:border-navy hover:text-navy"
                aria-label="DataForge on X"
              >
                𝕏
              </a>
            </div>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <p className="text-[12px] font-medium text-navy">{col.title}</p>
              <ul className="mt-5 space-y-3.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-[13px] text-muted transition-colors hover:text-navy">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-line py-6 text-[11.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 DataForge Analytics Limited. All rights reserved.</p>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:text-navy">Privacy policy</Link>
            <Link href="/terms" className="hover:text-navy">Terms of service</Link>
            <a href="#top" className="hover:text-navy">Back to top</a>
          </div>
        </div>
      </div>

      {/* Oversized wordmark, fading into the page */}
      <div className="pointer-events-none relative select-none" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_100%,rgba(14,154,167,0.10),transparent_70%)]" />
        <div className="container-x flex items-center justify-center gap-[3vw] pb-6 pt-4">
          <LogoMark size={190} className="h-[14vw] max-h-[190px] w-auto opacity-90" />
          <span className="font-display text-[15vw] font-bold leading-none tracking-[-0.06em] lg:text-[180px]">
            <span className="bg-gradient-to-b from-navy/80 to-navy/20 bg-clip-text text-transparent">Data</span>
            <span className="bg-gradient-to-b from-orange/90 to-orange/30 bg-clip-text text-transparent">Forge</span>
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-white to-transparent" />
      </div>
    </footer>
  );
}
