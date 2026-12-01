import type { ReactNode } from "react";

export function Section({ id, num, title, children }: { id: string; num: number; title: string; children: ReactNode }) {
  return (
    <section id={id} className="sec" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>
        <span className="sec-num">{num}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}
