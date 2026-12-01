import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import type { Assumption } from "../generated/schema";
import type { Level } from "../data";
import { LEVEL_SV, num, pct } from "../format";

const STEP_PX = 24;

/** Värdet på ett läge. Slås bara upp, inget räknas. */
export function levelValue(a: Assumption, level: Level): string {
  const v = a[level];
  return a.unit === "andel" ? pct(v, 0) : num(v, 3);
}

/**
 * Ett antagande som ett tal mitt i meningen. Klick eller Enter går till nästa läge,
 * piltangenter och sidledes dragning stegar. Varje läge är ett förberäknat scenario.
 */
export function ReactiveNumber({
  assumption,
  level,
  onChange,
}: {
  assumption: Assumption;
  level: Level;
  onChange: (l: Level) => void;
}) {
  const levels = assumption.slider!.levels as Level[];
  const idx = levels.indexOf(level);
  const cur = useRef(idx);
  cur.current = idx;
  const drag = useRef<{ x: number; moved: boolean } | null>(null);

  const step = (d: number) => {
    const n = Math.min(levels.length - 1, Math.max(0, cur.current + d));
    if (n !== cur.current) {
      cur.current = n;
      onChange(levels[n]);
    }
  };
  const cycle = () => onChange(levels[(idx + 1) % levels.length]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") (e.preventDefault(), step(1));
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") (e.preventDefault(), step(-1));
  };
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, moved: false };
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const steps = Math.trunc((e.clientX - d.x) / STEP_PX);
    if (steps !== 0) {
      step(steps);
      d.x += steps * STEP_PX;
      d.moved = true;
    }
  };
  const onPointerUp = () => {
    // Behåll "moved" till click-händelsen, som avgör om den ska ignoreras.
    window.setTimeout(() => (drag.current = null), 0);
  };
  const onClick = () => {
    if (drag.current?.moved) return;
    cycle();
  };

  const value = levelValue(assumption, level);
  return (
    <span className="rn-wrap">
      <button
        type="button"
        className="rn"
        onClick={onClick}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        aria-label={`${assumption.slider!.ui_label}: ${value} ${assumption.unit}, läge ${LEVEL_SV[level]}. Enter byter läge, piltangenterna stegar.`}
      >
        {value}
      </button>
      <span className="rn-tip" aria-hidden>
        {levels.map((l, i) => (
          <span key={l}>
            {i > 0 && " / "}
            {l === level ? <b>{LEVEL_SV[l]}</b> : <span>{LEVEL_SV[l]}</span>}
          </span>
        ))}
        <span> · {assumption.unit}</span>
      </span>
    </span>
  );
}
