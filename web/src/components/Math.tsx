import katex from "katex";

/** Visar en definition med KaTeX. Bara presentation: inget räknas här. */
export function Math({ tex, display = false, label }: { tex: string; display?: boolean; label?: string }) {
  const html = katex.renderToString(tex, { displayMode: display, throwOnError: false, output: "htmlAndMathml" });
  const Tag = display ? "div" : "span";
  return <Tag className={display ? "formula" : undefined} role={label ? "math" : undefined} aria-label={label} dangerouslySetInnerHTML={{ __html: html }} />;
}
