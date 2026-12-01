import { CHAPTERS } from "../chapters";
import { ChapterIcon } from "./Icons";

/** Klick utan modifierare, så att "öppna i ny flik" fortsätter fungera. */
export function plainClick(e: React.MouseEvent): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

/** Symboldocka längst ner. Den aktiva symbolen är röd med en handritad cirkel runt. */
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
                {c.num && <span className="dock-n num" aria-hidden>{c.num}</span>}
                <span className="dock-sym">
                  <ChapterIcon id={c.id} />
                  {active && (
                    <svg className="dock-circle" viewBox="0 0 60 60" aria-hidden focusable="false">
                      <path pathLength={1} d="M30 3.6 C46 2.6 58 14 56.4 31 C54.6 47 40.6 57.6 27 56.2 C12 54.8 3 42 5 27.6 C7 14 19.6 5.6 36.4 7.4" />
                    </svg>
                  )}
                </span>
                <span className="dock-label sc" aria-hidden>{c.short}</span>
                {!active && <span className="dock-tip" aria-hidden>{c.title}</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
