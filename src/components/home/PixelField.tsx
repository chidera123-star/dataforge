// Soft, blurred pixel mosaic on both sides of the hero. Deterministic, so it is
// server-rendered and identical on every request.

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function Side({ side, colour, seed }: { side: "left" | "right"; colour: string; seed: number }) {
  const cols = 14;
  const rows = 16;
  const size = 34;
  const rand = rng(seed);
  const cells: { x: number; y: number; o: number; twinkle: boolean; delay: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // distance from the outer edge: 0 at edge, 1 towards the centre
      const edge = side === "left" ? c / cols : 1 - c / cols;
      const vertical = 1 - Math.abs(r / rows - 0.55) * 0.9;
      const base = Math.max(0, (1 - edge) ** 2.2 * vertical);
      const o = base * (0.35 + rand() * 0.65);
      if (o < 0.04) continue;
      cells.push({ x: c * size, y: r * size, o, twinkle: rand() > 0.9, delay: rand() * 6 });
    }
  }
  return (
    <svg
      viewBox={`0 0 ${cols * size} ${rows * size}`}
      preserveAspectRatio={side === "left" ? "xMinYMid slice" : "xMaxYMid slice"}
      className={`absolute top-0 h-full w-[36%] ${side === "left" ? "left-0" : "right-0"}`}
      style={{ filter: "blur(7px)" }}
      aria-hidden="true"
    >
      {cells.map((cell, i) => (
        <rect
          key={i}
          x={cell.x}
          y={cell.y}
          width={size + 0.5}
          height={size + 0.5}
          fill={colour}
          opacity={cell.o * 0.34}
          className={cell.twinkle ? "pixel-twinkle" : undefined}
          style={cell.twinkle ? { animationDelay: `${cell.delay}s` } : undefined}
        />
      ))}
    </svg>
  );
}

export function PixelField() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <Side side="left" colour="#0E9AA7" seed={7} />
      <Side side="right" colour="#F26B21" seed={23} />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-canvas to-transparent" />
    </div>
  );
}
