import { RESULT_FILES } from "../data";

// Tolv lottsedlar i glasskålen: [x, y, rotation]
const SLIPS: [number, number, number][] = [
  [58, 74, -14], [92, 70, 8], [128, 73, -5], [164, 70, 12], [198, 75, -9],
  [74, 98, 10], [112, 96, -12], [150, 99, 6], [184, 97, -6],
  [96, 124, -8], [132, 126, 14], [166, 123, -10],
];

export type LoadPhase = "loading" | "rising" | "ready";

/** Laddningssida: glasskål med lottsedlar, en sedel stiger och blir titeln. */
export function Loading({ loaded, phase, error }: { loaded: Set<string>; phase: LoadPhase; error: string | null }) {
  if (error) {
    return (
      <div className="loading" role="alert">
        <div className="loading-error">
          <h1 className="sc">Resultaten kunde inte läsas</h1>
          <p>{error}.</p>
          <p>
            Kör <code>python build.py</code> och sedan <code>npm run dev</code>.
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className={`loading ${phase === "rising" ? "is-rising" : ""}`} role="status" aria-live="polite" aria-label="Läser resultat">
      <div className="loading-title" aria-hidden>
        <div className="loading-slip">Panem som system</div>
      </div>
      <svg className="loading-bowl" viewBox="0 0 260 190" role="img" aria-label="Glasskål med lottsedlar">
        <ellipse className="stroke" cx="130" cy="58" rx="100" ry="13" />
        {SLIPS.map(([x, y, r], i) => (
          <g key={i} className="bob" style={{ animationDelay: `${(i * 0.37) % 3}s`, ["--r" as string]: `${r}deg` }}>
            <rect className="paper" x={x - 15} y={y - 9} width="30" height="18" transform={`rotate(${r} ${x} ${y})`} />
            <line className="stroke" x1={x - 8} x2={x + 6} y1={y - 2} y2={y - 2} transform={`rotate(${r} ${x} ${y})`} style={{ strokeWidth: 0.8 }} />
          </g>
        ))}
        <path className="glass" d="M30 58 C 34 142, 78 174, 130 174 C 182 174, 226 142, 230 58 C 214 72, 50 72, 30 58 Z" />
        <path className="stroke" d="M48 92 C 54 120, 70 140, 92 152" style={{ opacity: 0.45 }} />
        <path className="stroke" d="M100 176 L 96 184 C 120 190, 140 190, 164 184 L 160 176" />
      </svg>
      <ul className="typewriter" aria-hidden>
        {RESULT_FILES.map((f, i) => {
          const text = `${f}.json`;
          return (
            <li key={f} style={{ ["--i" as string]: i }}>
              <span className="tw" style={{ ["--len" as string]: text.length }}>
                {text}
              </span>
              {loaded.has(f) ? <span className="tick">✓</span> : <span className="wait">…</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
