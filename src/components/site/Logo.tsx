import Link from "next/link";

/** Hexagon + three rising bars (light teal → teal → forge orange). */
export function LogoMark({ size = 28, outline = false, className = "" }: { size?: number; outline?: boolean; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <polygon
        points="50,4 90,27 90,73 50,96 10,73 10,27"
        fill={outline ? "#12294a" : "#0B1F3A"}
        stroke={outline ? "#0E9AA7" : "none"}
        strokeWidth={outline ? 5 : 0}
        strokeLinejoin="round"
      />
      <rect x="29" y="52" width="11" height="19" rx="2.5" fill="#5FD3DC" />
      <rect x="44.5" y="40" width="11" height="31" rx="2.5" fill="#0E9AA7" />
      <rect x="60" y="27" width="11" height="44" rx="2.5" fill="#F26B21" />
      <rect x="26" y="74.5" width="48" height="3.5" rx="1.75" fill="#fff" />
    </svg>
  );
}

export function Logo({ dark = false, href = "/", compact = false }: { dark?: boolean; href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2" aria-label="DataForge Analytics Limited, home">
      <LogoMark size={compact ? 26 : 30} outline={dark} />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[15px] font-bold tracking-[-0.03em]">
          <span className={dark ? "text-white" : "text-navy"}>Data</span>
          <span className="text-orange">Forge</span>
        </span>
        {!compact && (
          <span className="mt-[3px] text-[6.5px] font-semibold tracking-[0.32em] text-teal">ANALYTICS LIMITED</span>
        )}
      </span>
    </Link>
  );
}
