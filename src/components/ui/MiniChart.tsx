// Tiny decorative charts used in mock dashboards and project cards.
type Kind = "bars" | "line" | "area" | "donut" | "scatter" | "funnel";

const TEAL = "#0E9AA7";
const TEAL_L = "#5FD3DC";
const ORANGE = "#F26B21";
const NAVY = "#0B1F3A";
const ROYAL = "#2F6FDE";

export function MiniChart({ kind, className = "" }: { kind: Kind; className?: string }) {
  const common = { viewBox: "0 0 200 110", className, "aria-hidden": true as const };
  switch (kind) {
    case "bars": {
      const v = [38, 52, 44, 66, 58, 80, 72, 94];
      return (
        <svg {...common}>
          {[25, 55, 85].map((y) => <line key={y} x1="0" x2="200" y1={y} y2={y} stroke="#E6E9EF" strokeWidth="0.6" />)}
          {v.map((h, i) => (
            <rect key={i} x={8 + i * 24} y={105 - h} width="14" height={h} rx="2.5" fill={i === v.length - 1 ? ORANGE : i % 2 ? TEAL : TEAL_L} />
          ))}
        </svg>
      );
    }
    case "line":
    case "area": {
      const pts = [70, 62, 66, 50, 54, 40, 44, 30, 34, 18];
      const d = pts.map((y, i) => `${i ? "L" : "M"}${i * 22},${y}`).join(" ");
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={`g-${kind}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={TEAL} stopOpacity="0.25" />
              <stop offset="1" stopColor={TEAL} stopOpacity="0" />
            </linearGradient>
          </defs>
          {[25, 55, 85].map((y) => <line key={y} x1="0" x2="200" y1={y} y2={y} stroke="#E6E9EF" strokeWidth="0.6" />)}
          {kind === "area" && <path d={`${d} L198,110 L0,110 Z`} fill={`url(#g-${kind})`} />}
          <path d={d} fill="none" stroke={TEAL} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          <path
            d={[86, 80, 84, 76, 78, 70, 74, 66, 68, 60].map((y, i) => `${i ? "L" : "M"}${i * 22},${y}`).join(" ")}
            fill="none" stroke={ORANGE} strokeWidth="1.6" strokeDasharray="3 3" strokeLinecap="round"
          />
          <circle cx={198} cy={18} r="3.5" fill={TEAL} stroke="#fff" strokeWidth="1.5" />
        </svg>
      );
    }
    case "donut": {
      const segs = [
        { v: 0.42, c: TEAL },
        { v: 0.26, c: ORANGE },
        { v: 0.18, c: ROYAL },
        { v: 0.14, c: TEAL_L },
      ];
      const r = 36;
      const C = 2 * Math.PI * r;
      let acc = 0;
      return (
        <svg {...common}>
          <g transform="translate(60 55) rotate(-90)">
            {segs.map((s, i) => {
              const el = (
                <circle key={i} r={r} fill="none" stroke={s.c} strokeWidth="14" strokeDasharray={`${s.v * C - 2} ${C}`} strokeDashoffset={-acc * C} />
              );
              acc += s.v;
              return el;
            })}
          </g>
          <text x="60" y="59" textAnchor="middle" fontSize="13" fontWeight="600" fill={NAVY}>87%</text>
          {segs.map((s, i) => (
            <g key={i} transform={`translate(118 ${26 + i * 18})`}>
              <rect width="8" height="8" rx="2" fill={s.c} />
              <rect x="14" y="2" width={50 - i * 8} height="4" rx="2" fill="#E6E9EF" />
            </g>
          ))}
        </svg>
      );
    }
    case "scatter": {
      const rand = (i: number) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
      return (
        <svg {...common}>
          {[25, 55, 85].map((y) => <line key={y} x1="0" x2="200" y1={y} y2={y} stroke="#E6E9EF" strokeWidth="0.6" />)}
          {Array.from({ length: 34 }, (_, i) => {
            const cluster = i % 3;
            const cx = [45, 105, 160][cluster] + (rand(i) - 0.5) * 50;
            const cy = [70, 45, 28][cluster] + (rand(i + 99) - 0.5) * 34;
            return <circle key={i} cx={cx} cy={cy} r={2.6 + rand(i + 7) * 2} fill={[TEAL_L, TEAL, ORANGE][cluster]} opacity="0.85" />;
          })}
        </svg>
      );
    }
    case "funnel": {
      const v = [100, 72, 48, 30, 18];
      return (
        <svg {...common}>
          {v.map((w, i) => (
            <g key={i}>
              <rect x={100 - w * 0.9} y={6 + i * 20} width={w * 1.8} height="15" rx="3" fill={i === v.length - 1 ? ORANGE : i % 2 ? TEAL : TEAL_L} />
            </g>
          ))}
        </svg>
      );
    }
  }
}
