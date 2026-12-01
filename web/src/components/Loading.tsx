import { RESULT_FILES } from "../data";

export type LoadPhase = "loading" | "rising" | "ready";

/** Laddningssida: titeln och ett tunt streck som växer en fjärdedel per inläst resultatfil. */
export function Loading({ loaded, error }: { loaded: Set<string>; phase: LoadPhase; error: string | null }) {
  if (error) {
    return (
      <div className="loading" role="alert">
        <div className="loading-error">
          <h1>Resultaten kunde inte läsas</h1>
          <p>{error}.</p>
          <p>
            Kör <code>python build.py</code> och sedan <code>npm run dev</code>.
          </p>
        </div>
      </div>
    );
  }
  const total = RESULT_FILES.length;
  const done = RESULT_FILES.filter((f) => loaded.has(f)).length;
  const shown = Math.min(done + 1, total);
  return (
    <div className="loading" role="status" aria-live="polite" aria-label="Läser resultat">
      <h1 className="loading-title">Panem som system</h1>
      <div className="loading-bar" aria-hidden>
        <span style={{ width: `${(done / total) * 100}%` }} />
      </div>
      <p className="loading-line">Läser resultat {shown} av {total}</p>
    </div>
  );
}
