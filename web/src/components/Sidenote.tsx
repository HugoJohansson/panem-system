import type { ReactNode } from "react";

/** Sidanteckning. I högermarginalen på breda skärmar, annars en liten ruta i texten. Numreringen sköts av CSS. */
export function Sidenote({ children }: { children: ReactNode }) {
  return (
    <span className="sn">
      <span className="sn-mark" aria-hidden />
      <span className="sn-body" role="note">
        {children}
      </span>
    </span>
  );
}
