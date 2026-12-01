import type { ReactNode } from "react";

/** Handritade kapitelsymboler. Streck med runda ändar, lätt skeva banor, färg ur currentColor. */
function Svg({ children }: { children: ReactNode }) {
  return (
    <svg className="chapter-icon" viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      {children}
    </svg>
  );
}

const PAPER = { fill: "var(--paper)" };

/** Vikt papper med två textrader. */
function Sheet() {
  return (
    <Svg>
      <path d="M8.2 4.2 C12 3.6 17.6 4.3 22 4 L26 8.6 C26.4 14 25.6 21 26 27.8 C20 28.4 13 27.6 7.8 28 C8.3 21 7.6 11 8.2 4.2 Z" />
      <path d="M22 4 C21.6 6 22.3 7.7 22 8.6 L26 8.4" />
      <path d="M12 15.2 C15 14.6 19 15.3 22 14.8" />
      <path d="M12 20.4 C14 19.8 17 20.5 19.2 20" />
    </Svg>
  );
}

/** Glasskål med tre lottsedlar. */
function Bowl() {
  return (
    <Svg>
      <g style={PAPER}>
        <rect x="8.5" y="5.5" width="8" height="5" rx="0.6" transform="rotate(-13 12.5 8)" />
        <rect x="15.2" y="4.4" width="8" height="5" rx="0.6" transform="rotate(9 19 7)" />
        <rect x="11.5" y="8" width="7.4" height="4.6" rx="0.6" transform="rotate(-3 15 10)" />
      </g>
      <path d="M4.4 11.4 C5 20 9 25.8 16 25.9 C23 25.8 27 20 27.6 11.2" />
      <path d="M4.4 11.4 C9 13.6 23 13.7 27.6 11.2" />
      <path d="M12.2 27 L11.6 29 C15 29.8 17.2 29.8 20.6 29 L19.9 27" />
    </Svg>
  );
}

/** Vetax. */
function Wheat() {
  const pair = (by: number) => (
    <g key={by}>
      <path d={`M16 ${by} C12.4 ${by - 1} 10.8 ${by - 4} 11 ${by - 6.6} C14 ${by - 6} 15.8 ${by - 3.4} 16 ${by} Z`} />
      <path d={`M16 ${by} C19.6 ${by - 1.1} 21.3 ${by - 4} 21 ${by - 6.5} C18 ${by - 6.1} 16.2 ${by - 3.5} 16 ${by} Z`} />
    </g>
  );
  return (
    <Svg>
      <path d="M16 30.2 C16.4 24 15.6 17 16 9.6" />
      {[23, 18, 13].map(pair)}
      <path d="M16 2.4 C14.2 4.4 14.3 7.6 16 10 C17.8 7.6 17.7 4.4 16 2.4 Z" />
    </Svg>
  );
}

/** Litet tornadodiagram: fyra staplar med minskande längd kring en lodrät axel. */
function Tornado() {
  const bar = (x1: number, x2: number, y: number) => (
    <path key={y} d={`M${x1} ${y - 1.9} L${x2} ${y - 1.7} L${x2 + 0.2} ${y + 1.8} L${x1 - 0.1} ${y + 1.9} Z`} style={PAPER} />
  );
  return (
    <Svg>
      <path d="M16.2 3.6 C15.8 11 16.3 20 16 28.6" />
      {bar(4.6, 27.4, 7)}
      {bar(8, 25, 13)}
      {bar(10.6, 22.2, 19)}
      {bar(13.2, 19.4, 25)}
    </Svg>
  );
}

/** Uppslagen bok. */
function Book() {
  return (
    <Svg>
      <path d="M16 8.2 C12 6 7 5.9 3.4 7.5 L3.6 24.2 C7 22.7 12 22.9 16 25.2 C20 22.9 25 22.7 28.4 24.2 L28.6 7.5 C25 5.9 20 6 16 8.2 Z" />
      <path d="M16 8.2 C16.3 14 15.8 19 16 25.2" />
      <path d="M6.6 11.6 C9 11 11.6 11.4 13.2 12.4" />
      <path d="M6.6 15.8 C9 15.2 11.6 15.6 13.2 16.6" />
      <path d="M18.8 12.4 C20.4 11.4 23 11 25.4 11.6" />
      <path d="M18.8 16.6 C20.4 15.6 23 15.2 25.4 15.8" />
    </Svg>
  );
}

const ICONS: Record<string, () => ReactNode> = {
  oversikt: Sheet,
  skorden: Bowl,
  floden: Wheat,
  kanslighet: Tornado,
  kallor: Book,
};

export function ChapterIcon({ id }: { id: string }) {
  const I = ICONS[id];
  return I ? <I /> : null;
}
