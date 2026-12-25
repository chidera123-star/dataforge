"use client";

import { useEffect, useRef, useState } from "react";
import { BarChart3, Code2, Database, FileQuestion, FolderCheck, Sheet } from "lucide-react";

const cards = [
  { icon: FileQuestion, title: "Raw data", sub: "“What is a pivot table?”", s: [17, 22, -6], tone: "bg-mist text-slate" },
  { icon: Sheet, title: "Excel", sub: "Clean and analyse data", s: [70, 16, 4], tone: "bg-ice text-teal-dark" },
  { icon: Database, title: "SQL", sub: "Query business databases", s: [40, 52, 3], tone: "bg-ice text-teal-dark" },
  { icon: BarChart3, title: "Power BI", sub: "Build dashboards", s: [84, 58, -5], tone: "bg-ice text-teal-dark" },
  { icon: Code2, title: "Python", sub: "Explore with pandas", s: [20, 80, 5], tone: "bg-ice text-teal-dark" },
  { icon: FolderCheck, title: "Portfolio", sub: "Verified, job-ready", s: [64, 86, -3], tone: "bg-orange-50 text-orange-600" },
] as const;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

export function ForgeSlider() {
  const [value, setValue] = useState(0);
  const raf = useRef<number | null>(null);

  useEffect(() => () => { if (raf.current) cancelAnimationFrame(raf.current); }, []);

  const animateTo = (target: number) => {
    if (raf.current) cancelAnimationFrame(raf.current);
    const from = value;
    const start = performance.now();
    const dur = 1100;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      setValue(from + (target - from) * ease(p));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const t = value / 100;
  const done = value > 99;

  return (
    <div className="overflow-hidden rounded-[22px] border border-line bg-white">
      <div className="relative h-[380px] bg-[radial-gradient(70%_70%_at_50%_45%,#eef7f8,transparent_75%)] sm:h-[420px]">
        <div
          className="pointer-events-none absolute inset-x-[8%] bottom-[11%] h-px bg-navy/15 transition-opacity duration-500"
          style={{ opacity: t }}
        />
        {cards.map((c, i) => {
          // Target: a rising staircase, like the bars in the DataForge mark
          const tx = 13 + i * 14.8;
          const ty = 78 - i * 10.5;
          const x = lerp(c.s[0], tx, t);
          const y = lerp(c.s[1], ty, t);
          const r = lerp(c.s[2], 0, t);
          return (
            <div
              key={c.title}
              className="absolute w-[128px] sm:w-[168px]"
              style={{ left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -50%) rotate(${r}deg)` }}
            >
              <div
                className="flex items-center gap-2.5 rounded-xl border bg-white px-3 py-2.5 shadow-[0_10px_30px_-14px_rgba(11,31,58,0.3)] transition-colors duration-300"
                style={{ borderColor: t > 0.95 ? (i === cards.length - 1 ? "#F26B21" : "#0E9AA7") : "#E6E9EF" }}
              >
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${c.tone}`}>
                  <c.icon className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-semibold text-navy">{c.title}</span>
                  <span className="block truncate text-[10.5px] text-muted">{c.sub}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col items-stretch gap-5 border-t border-line px-6 py-6 sm:flex-row sm:items-center sm:px-[22%]">
        <div className="flex-1">
          <div className="mb-3 flex justify-between text-[12px] text-slate">
            <span>Zero experience</span>
            <span>Job-ready</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={value}
            onChange={(e) => {
              if (raf.current) cancelAnimationFrame(raf.current);
              setValue(Number(e.target.value));
            }}
            className="forge-range w-full"
            aria-label="Forge progress from zero experience to job-ready"
            style={{ ["--fill" as string]: `${value}%` }}
          />
        </div>
        <button type="button" onClick={() => animateTo(done ? 0 : 100)} className="btn btn-dark sm:w-[140px]">
          {done ? "Start again" : "Forge it"}
        </button>
      </div>
    </div>
  );
}
