import { createContext, useContext, type ReactNode } from "react";

/** id -> löpnummer i källförteckningen. Numreringen byggs i Article. */
const CiteContext = createContext<Map<string, { n: number; rule: string }>>(new Map());

export function CiteProvider({ value, children }: { value: Map<string, { n: number; rule: string }>; children: ReactNode }) {
  return <CiteContext.Provider value={value}>{children}</CiteContext.Provider>;
}

/** Hakparentes med ett eller flera källnummer: [3] eller [3, 4]. */
export function Cite({ ids }: { ids: string[] }) {
  const map = useContext(CiteContext);
  const found = ids.map((id) => ({ id, ...map.get(id) })).filter((x): x is { id: string; n: number; rule: string } => x.n !== undefined);
  if (!found.length) return null;
  return (
    <span className="cite">
      [
      {found.map((f, i) => (
        <span key={f.id}>
          {i > 0 && ", "}
          <a href={`#kalla-${f.n}`} title={f.rule} aria-label={`Källa ${f.n}: ${f.rule}`}>
            {f.n}
          </a>
        </span>
      ))}
      ]
    </span>
  );
}
