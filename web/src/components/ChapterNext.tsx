import type { CSSProperties } from "react";
import { CHAPTERS, chapterLabel } from "../chapters";
import { plainClick } from "./Dock";
import { ChapterIcon } from "./Icons";

/** Kortet i slutet av ett kapitel: vidare till nästa, med en liten länk tillbaka. Som en lottsedel. */
export function ChapterNext({ current, onGo }: { current: string; onGo: (id: string) => void }) {
  const i = CHAPTERS.findIndex((c) => c.id === current);
  const next = CHAPTERS[(i + 1) % CHAPTERS.length];
  const prev = i > 0 ? CHAPTERS[i - 1] : null;
  const wraps = i === CHAPTERS.length - 1;
  const link = (id: string) => (e: React.MouseEvent) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    onGo(id);
  };
  return (
    <nav className="chapter-next" aria-label="Nästa kapitel">
      <a href={`#${next.id}`} className="next-slip" onClick={link(next.id)} style={{ "--rot": "-1.2deg" } as CSSProperties}>
        <span className="next-sym"><ChapterIcon id={next.id} /></span>
        <span className="next-text">
          <span className="next-kicker sc">{wraps ? "Tillbaka till början" : "Nästa"}</span>
          <span className="next-title">{chapterLabel(next)} →</span>
        </span>
      </a>
      {prev && (
        <a href={`#${prev.id}`} className="next-prev" onClick={link(prev.id)}>
          ← Föregående: {chapterLabel(prev)}
        </a>
      )}
    </nav>
  );
}
