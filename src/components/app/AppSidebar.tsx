"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Award, Bell, BookOpen, BriefcaseBusiness, CalendarClock, ChartColumn, ClipboardList, Compass, CreditCard,
  FolderKanban, GraduationCap, HeartHandshake, Inbox, LayoutGrid, ListChecks, Megaphone, Menu, Newspaper, Presentation,
  Settings, Users, X,
} from "lucide-react";
import { Logo } from "@/components/site/Logo";

const Icons = {
  Award, Bell, BookOpen, BriefcaseBusiness, CalendarClock, ChartColumn, ClipboardList, Compass, CreditCard,
  FolderKanban, GraduationCap, HeartHandshake, Inbox, LayoutGrid, ListChecks, Megaphone, Newspaper, Presentation, Settings, Users,
};

export type NavItem = { href: string; label: string; icon: keyof typeof Icons };

export function AppSidebar({ items, accent, footer }: { items: NavItem[]; accent: "teal" | "orange"; footer?: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const activeCls = accent === "teal" ? "bg-teal text-white" : "bg-orange text-navy";

  const nav = (
    <nav className="mt-8 space-y-0.5" aria-label="Portal">
      {items.map((item) => {
        const Icon = Icons[item.icon];
        const root = item.href.split("/").length === 2;
        const active = root ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[12.5px] transition-colors ${
              active ? `${activeCls} font-medium` : "text-white/60 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col overflow-y-auto bg-navy px-4 py-6 lg:flex">
        <div className="px-2"><Logo dark /></div>
        {nav}
        <div className="mt-auto pt-6">{footer}</div>
      </aside>

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 left-5 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-navy text-white shadow-lg lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="h-4 w-4" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-[260px] overflow-y-auto bg-navy px-4 py-6">
            <div className="flex items-center justify-between px-2">
              <Logo dark />
              <button type="button" onClick={() => setOpen(false)} className="text-white/60" aria-label="Close navigation"><X className="h-4 w-4" /></button>
            </div>
            {nav}
            <div className="pt-6">{footer}</div>
          </aside>
        </div>
      )}
    </>
  );
}

/** Shown while the sidebar (which reads the URL) streams in on dynamic routes. */
export function AppSidebarFallback() {
  return (
    <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col bg-navy px-4 py-6 lg:flex">
      <div className="px-2"><Logo dark /></div>
    </aside>
  );
}
