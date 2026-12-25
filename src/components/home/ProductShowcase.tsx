"use client";

import { useEffect, useState } from "react";
import {
  Award, Bell, BookOpen, Briefcase, CalendarClock, ClipboardList, FolderKanban, LayoutGrid, Search, Users,
} from "lucide-react";
import { MiniChart } from "@/components/ui/MiniChart";

const features = [
  { key: "overview", title: "Every lesson. One clear path.", sub: "Your pathway, progress and next step on one screen." },
  { key: "live", title: "Live classes, one click away.", sub: "Join sessions, catch up on recordings, track attendance." },
  { key: "assignments", title: "Real feedback on real work.", sub: "Submit, get instructor notes, improve, get approved." },
  { key: "portfolio", title: "Proof, not promises.", sub: "Verified projects in a public portfolio employers can see." },
] as const;

type Key = (typeof features)[number]["key"];
const DURATION = 5200;

const side = [
  { icon: LayoutGrid, label: "Overview", key: "overview" },
  { icon: BookOpen, label: "Learning", key: null },
  { icon: CalendarClock, label: "Live Classes", key: "live" },
  { icon: ClipboardList, label: "Assignments", key: "assignments" },
  { icon: FolderKanban, label: "My Portfolio", key: "portfolio" },
  { icon: Users, label: "Mentorship", key: null },
  { icon: Briefcase, label: "Career Centre", key: null },
  { icon: Award, label: "Certificates", key: null },
] as const;

export function ProductShowcase() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setActive((a) => (a + 1) % features.length), DURATION);
    return () => clearTimeout(t);
  }, [active, paused]);

  const current = features[active].key;
  const left = features.slice(0, 2);
  const right = features.slice(2);

  const caption = (f: (typeof features)[number], i: number) => {
    const on = i === active;
    return (
      <button
        key={f.key}
        type="button"
        onClick={() => setActive(i)}
        className="group block w-full py-5 text-left"
        aria-pressed={on}
      >
        <p className={`text-[15px] font-medium leading-snug transition-colors duration-300 ${on ? "text-navy" : "text-muted/70 group-hover:text-slate"}`}>
          {f.title}
        </p>
        <p className={`mt-1.5 text-[12.5px] leading-relaxed transition-colors duration-300 ${on ? "text-slate" : "text-muted/50"}`}>{f.sub}</p>
        <div className="mt-4 h-px w-full bg-line">
          {on && (
            <div
              key={active}
              className="h-[2px] -translate-y-[0.5px] bg-teal"
              style={paused ? { width: "100%" } : { animation: `grow ${DURATION}ms linear both` }}
            />
          )}
        </div>
      </button>
    );
  };

  return (
    <div
      className="grid items-center gap-8 lg:grid-cols-[220px_1fr_220px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <style>{`@keyframes grow { from { width: 0% } to { width: 100% } }`}</style>
      <div className="order-2 lg:order-1">{left.map((f, i) => caption(f, i))}</div>

      {/* Mock app window */}
      <div className="order-1 overflow-hidden rounded-[18px] border border-line bg-white shadow-[0_40px_80px_-40px_rgba(11,31,58,0.35)] lg:order-2">
        <div className="flex h-[380px] text-[9px] sm:h-[420px]">
          <aside className="hidden w-[150px] shrink-0 flex-col bg-navy p-3 sm:flex">
            <div className="mb-4 flex items-center gap-1.5 px-1.5">
              <svg width="14" height="14" viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,4 90,27 90,73 50,96 10,73 10,27" fill="#12294a" stroke="#0E9AA7" strokeWidth="6"/><rect x="29" y="52" width="11" height="19" rx="2.5" fill="#5FD3DC"/><rect x="44.5" y="40" width="11" height="31" rx="2.5" fill="#0E9AA7"/><rect x="60" y="27" width="11" height="44" rx="2.5" fill="#F26B21"/></svg>
              <span className="text-[10px] font-semibold text-white">Data<span className="text-orange">Forge</span></span>
            </div>
            {side.map((s) => {
              const on = s.key === current;
              return (
                <div
                  key={s.label}
                  className={`mb-0.5 flex items-center gap-2 rounded-md px-2 py-[6px] transition-colors duration-300 ${on ? "bg-teal text-white" : "text-white/55"}`}
                >
                  <s.icon className="h-2.5 w-2.5" />
                  {s.label}
                </div>
              );
            })}
          </aside>

          <div className="flex min-w-0 flex-1 flex-col bg-mist">
            <div className="flex items-center justify-between border-b border-line bg-white px-4 py-2.5">
              <div className="flex w-[180px] items-center gap-1.5 rounded-md border border-line px-2 py-1 text-muted">
                <Search className="h-2.5 w-2.5" /> Search lessons…
              </div>
              <div className="flex items-center gap-2">
                <Bell className="h-3 w-3 text-slate" />
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-orange text-[8px] font-semibold text-navy">AO</div>
              </div>
            </div>
            <div className="relative flex-1 overflow-hidden p-4">
              <Screen k={current} />
            </div>
          </div>
        </div>
      </div>

      <div className="order-3">{right.map((f, i) => caption(f, i + 2))}</div>
    </div>
  );
}

function Screen({ k }: { k: Key }) {
  return (
    <div key={k} className="animate-fade-up">
      {k === "overview" && <Overview />}
      {k === "live" && <Live />}
      {k === "assignments" && <Assignments />}
      {k === "portfolio" && <Portfolio />}
    </div>
  );
}

const Box = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`rounded-lg border border-line bg-white p-3 ${className}`}>{children}</div>
);

function Overview() {
  const stages = ["Fundamentals", "Excel", "SQL", "Power BI", "Python", "Projects", "Career"];
  return (
    <div className="space-y-3">
      <div>
        <p className="text-[12px] font-semibold text-navy">Welcome back, Ada 👋</p>
        <p className="text-muted">Data Analytics Professional · Cohort 2</p>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {[["4", "Modules"], ["12", "Lessons done"], ["3", "Pending tasks"], ["2", "Projects"]].map(([v, l]) => (
          <Box key={l}><p className="text-[14px] font-semibold text-navy">{v}</p><p className="text-muted">{l}</p></Box>
        ))}
      </div>
      <Box>
        <div className="flex justify-between"><span className="font-medium text-navy">Overall progress</span><span className="font-semibold text-teal-dark">45%</span></div>
        <div className="mt-2 h-1.5 rounded-full bg-ice"><div className="h-full w-[45%] rounded-full bg-teal" /></div>
        <div className="mt-3 flex gap-1">
          {stages.map((s, i) => (
            <div key={s} className="flex-1">
              <div className={`h-1 rounded-full ${i < 2 ? "bg-teal" : i === 2 ? "bg-teal/40" : "bg-line"}`} />
              <p className={`mt-1 truncate text-[7.5px] ${i === 2 ? "font-semibold text-navy" : "text-muted"}`}>{s}</p>
            </div>
          ))}
        </div>
      </Box>
      <div className="grid grid-cols-2 gap-2">
        <Box>
          <p className="font-medium text-navy">Up next</p>
          <p className="mt-1 text-muted">SQL Fundamentals · Module 2, Lesson 4</p>
          <p className="mt-0.5 text-muted">Joins across multiple tables</p>
          <div className="mt-2 inline-block rounded bg-teal px-2 py-0.5 font-medium text-white">Continue</div>
        </Box>
        <Box><p className="font-medium text-navy">Weekly activity</p><MiniChart kind="bars" className="mt-1 h-[52px] w-full" /></Box>
      </div>
    </div>
  );
}

function Live() {
  const classes = [
    ["SQL clinic: window functions", "Today · 18:00", true],
    ["Power BI: DAX measures", "Thu · 18:00", false],
    ["Career: CV workshop", "Sat · 11:00", false],
  ] as const;
  return (
    <div className="space-y-3">
      <p className="text-[12px] font-semibold text-navy">Live Classes</p>
      {classes.map(([t, w, now]) => (
        <Box key={t} className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`flex h-7 w-7 items-center justify-center rounded-md ${now ? "bg-orange/15 text-orange-600" : "bg-ice text-teal-dark"}`}>
              <CalendarClock className="h-3 w-3" />
            </div>
            <div><p className="font-medium text-navy">{t}</p><p className="text-muted">{w} · Instructor: T. Bello</p></div>
          </div>
          <div className={`rounded px-2 py-1 font-medium ${now ? "bg-teal text-white" : "border border-line text-slate"}`}>{now ? "Join Class" : "Remind me"}</div>
        </Box>
      ))}
      <Box>
        <div className="flex justify-between"><span className="font-medium text-navy">Attendance</span><span className="text-teal-dark">11 / 12 sessions</span></div>
        <div className="mt-2 flex gap-1">{Array.from({ length: 12 }, (_, i) => <div key={i} className={`h-3 flex-1 rounded-sm ${i === 7 ? "bg-line" : "bg-teal"}`} />)}</div>
      </Box>
    </div>
  );
}

function Assignments() {
  return (
    <div className="space-y-3">
      <p className="text-[12px] font-semibold text-navy">Assignments</p>
      <Box>
        <div className="flex items-center justify-between">
          <p className="font-medium text-navy">Build an interactive sales dashboard</p>
          <span className="rounded-full bg-royal/10 px-2 py-0.5 text-royal">Under review</span>
        </div>
        <p className="mt-1 text-muted">Power BI · Submitted yesterday · github.com/ada/sales-dash</p>
      </Box>
      <Box className="border-teal/30">
        <div className="flex items-center justify-between">
          <p className="font-medium text-navy">Clean and analyse sales data</p>
          <span className="rounded-full bg-success/10 px-2 py-0.5 text-success">Approved · 92</span>
        </div>
        <div className="mt-2 rounded-md bg-ice p-2 text-slate">
          <span className="font-medium text-navy">Instructor feedback:</span> Great handling of missing values. Next time, document why you dropped the 2019 outliers.
        </div>
      </Box>
      <Box>
        <div className="flex items-center justify-between">
          <p className="font-medium text-navy">Extract information from a business database</p>
          <span className="rounded-full bg-[#F5A524]/15 px-2 py-0.5 text-[#9a6200]">Due Fri</span>
        </div>
        <pre className="mt-2 rounded-md bg-navy p-2 font-mono text-[8px] leading-relaxed text-teal-light">
{`SELECT region, SUM(revenue) AS total
FROM sales JOIN stores USING (store_id)
GROUP BY region ORDER BY total DESC;`}
        </pre>
      </Box>
    </div>
  );
}

function Portfolio() {
  const items = [
    { t: "Sales Analytics", k: "bars" as const },
    { t: "Customer Segments", k: "scatter" as const },
    { t: "Finance Trends", k: "area" as const },
  ];
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div><p className="text-[12px] font-semibold text-navy">My Portfolio</p><p className="text-muted">dataforge.com/portfolio/ada-okafor</p></div>
        <div className="rounded border border-line bg-white px-2 py-1 text-slate">Share link</div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {items.map((it) => (
          <Box key={it.t} className="!p-2">
            <MiniChart kind={it.k} className="h-[56px] w-full" />
            <p className="mt-1 font-medium text-navy">{it.t}</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-success">● Verified</p>
          </Box>
        ))}
      </div>
      <Box>
        <p className="font-medium text-navy">Career readiness</p>
        <div className="mt-2 flex items-center gap-2">
          <div className="h-1.5 flex-1 rounded-full bg-ice"><div className="h-full w-[70%] rounded-full bg-teal" /></div>
          <span className="font-semibold text-teal-dark">70%</span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1 text-muted">
          {["CV ✓", "LinkedIn ✓", "3 projects ✓", "GitHub ✓", "Assessment", "Mock interview"].map((x) => <span key={x}>{x}</span>)}
        </div>
      </Box>
    </div>
  );
}
