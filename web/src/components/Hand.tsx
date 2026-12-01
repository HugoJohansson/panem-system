/** Handskriven anteckning med en lätt skev pil. Bara presentation (SVG-geometri). */
export function HandNote({
  x,
  y,
  text,
  to,
  anchor = "start",
  bend = 0.25,
}: {
  x: number;
  y: number;
  text: string;
  /** Pilens spets i SVG-koordinater. Pilen börjar vid texten. */
  to?: [number, number];
  anchor?: "start" | "middle" | "end";
  bend?: number;
}) {
  let arrow = null;
  if (to) {
    const [x2, y2] = to;
    const x1 = anchor === "end" ? x + 4 : anchor === "middle" ? x : x - 4;
    const y1 = y - 6;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const cx = (x1 + x2) / 2 - dy * bend;
    const cy = (y1 + y2) / 2 + dx * bend;
    // Pilspetsen: två korta streck bakåt från slutpunkten, med lite olika längd.
    const ang = Math.atan2(y2 - cy, x2 - cx);
    const h = (a: number, len: number) => `M${x2},${y2} L${x2 - len * Math.cos(ang + a)},${y2 - len * Math.sin(ang + a)}`;
    arrow = (
      <g fill="none" stroke="var(--red)" strokeWidth={1.7} strokeLinecap="round" aria-hidden>
        <path d={`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`} />
        <path d={h(0.5, 9)} />
        <path d={h(-0.55, 7)} />
      </g>
    );
  }
  return (
    <g>
      <text x={x} y={y} textAnchor={anchor} className="hand" fontSize={21} fill="var(--red)" transform={`rotate(-3 ${x} ${y})`}>
        {text}
      </text>
      {arrow}
    </g>
  );
}
