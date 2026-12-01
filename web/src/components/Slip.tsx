import type { CSSProperties } from "react";

/** Lottsedel: en profil som knapp. Den valda får en röd penncirkel. */
export function Slip({
  name,
  sub,
  selected,
  index,
  onClick,
}: {
  name: string;
  sub: string;
  selected: boolean;
  index: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="slip"
      aria-pressed={selected}
      onClick={onClick}
      style={{ "--rot": index % 2 === 0 ? "-1.5deg" : "1deg" } as CSSProperties}
    >
      <span className="slip-name">{name}</span>
      <span className="slip-sub num">{sub}</span>
      {selected && (
        <svg className="slip-circle" viewBox="0 0 160 80" preserveAspectRatio="none" aria-hidden>
          <path pathLength={1} d="M20 42 C 12 16, 66 4, 108 7 C 152 10, 160 52, 124 68 C 90 80, 22 74, 10 46 C 6 32, 22 20, 44 14" />
        </svg>
      )}
    </button>
  );
}
