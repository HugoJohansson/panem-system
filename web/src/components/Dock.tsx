import { CHAPTERS } from "../chapters";
import { ChapterIcon } from "./Icons";

/** Klick utan modifierare, så att "öppna i ny flik" fortsätter fungera. */
export function plainClick(e: React.MouseEvent): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

/** Symboldocka längst ner. Symbol med kort etikett. Den aktiva är röd med ett streck ovanför. */
export function Dock({ current, onGo }: { current: string; onGo: (id: string) => void }) {
  return (
    <nav className="dock" aria-label="Kapitel">
      <ul>
        {CHAPTERS.map((c) => {
          const active = c.id === current;
          return (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                className="dock-btn"
                aria-label={c.num ? `Kapitel ${c.num}: ${c.title}` : c.title}
                aria-current={active ? "page" : undefined}
                onClick={(e) => {
                  if (!plainClick(e)) return;
                  e.preventDefault();
                  onGo(c.id);
                }}
              >
                <span className="dock-sym">
                  <ChapterIcon id={c.id} />
                </span>
                <span className="dock-label" aria-hidden>{c.short}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
