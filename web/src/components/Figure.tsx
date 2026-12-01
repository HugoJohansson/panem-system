import type { ReactNode } from "react";

/** Numrerad figur eller tabell med bildtext. Tabellens text står ovanför, figurens under. */
export function Figure({
  kind = "figur",
  n,
  id,
  caption,
  children,
  wide = true,
}: {
  kind?: "figur" | "tabell";
  n: number;
  id?: string;
  caption: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  const label = (
    <>
      <span className="fig-label sc">{kind === "figur" ? "Figur" : "Tabell"} {n}.</span>{" "}
    </>
  );
  const cap = (
    <figcaption>
      {label}
      {caption}
    </figcaption>
  );
  return (
    <figure id={id} className={`figure ${kind === "tabell" ? "table-fig" : ""} ${wide ? "wide" : ""}`} style={{ marginInline: 0 }}>
      {kind === "tabell" && cap}
      {children}
      {kind === "figur" && cap}
    </figure>
  );
}
