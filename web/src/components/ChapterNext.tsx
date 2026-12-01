import { CHAPTERS, chapterLabel } from "../chapters";
import { plainClick } from "./Dock";

/** En rad i slutet av kapitlet: föregående till vänster, nästa till höger. */
export function ChapterNext({ current, onGo }: { current: string; onGo: (id: string) => void }) {
  const i = CHAPTERS.findIndex((c) => c.id === current);
  const next = i >= 0 && i < CHAPTERS.length - 1 ? CHAPTERS[i + 1] : null;
  const prev = i > 0 ? CHAPTERS[i - 1] : null;
  const link = (id: string) => (e: React.MouseEvent) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    onGo(id);
  };
  return (
    <nav className="chapter-next" aria-label="Föregående och nästa kapitel">
      {prev && (
        <a href={`#${prev.id}`} onClick={link(prev.id)}>
          Föregående: {chapterLabel(prev)}
        </a>
      )}
      {next && (
        <a href={`#${next.id}`} className="cn-next" onClick={link(next.id)}>
          Nästa: {chapterLabel(next)}
        </a>
      )}
    </nav>
  );
}
