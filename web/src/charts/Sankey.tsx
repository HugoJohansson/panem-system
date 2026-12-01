import { sankey, sankeyLinkHorizontal, type SankeyLink, type SankeyNode } from "d3-sankey";
import { useMemo } from "react";
import type { FlowScenarioResult } from "../generated/schema";
import { mass } from "../format";
import { useWidth } from "../hooks";

type N = { id: string; name: string; kind: string };
type L = { source: string; target: string; value: number };
type LN = SankeyNode<N, L>;
type LL = SankeyLink<N, L>;

const H = 380;

/** Delar "Namn (tillägg)" på två rader, så att långa nodnamn inte klipps. */
function splitName(name: string): string[] {
  const i = name.indexOf(" (");
  return i > 0 ? [name.slice(0, i), name.slice(i + 1)] : [name];
}

/** Färg per mål: flödet till Kapitolium i accentfärgen, D12:s tesserae i bläck, resten i kol. */
function linkColor(target: string): { stroke: string; opacity: number } {
  if (target === "capitol") return { stroke: "var(--ember)", opacity: 0.55 };
  if (target === "d12.tesserae") return { stroke: "var(--ink)", opacity: 0.7 };
  return { stroke: "var(--coal)", opacity: 0.28 };
}

/** d3-sankey beräknar bara layouten. Allt ritas här som SVG. */
export function Sankey({ result }: { result: FlowScenarioResult }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const narrow = width < 560;
  const left = narrow ? 110 : 170;
  const right = narrow ? 128 : 220;

  const layout = useMemo(() => {
    if (width < 200) return null;
    const gen = sankey<N, L>()
      .nodeId((d) => d.id)
      .nodeWidth(10)
      .nodePadding(narrow ? 26 : 30)
      .nodeSort(null)
      .linkSort(null)
      .extent([
        [left, 10],
        [width - right, H - 30],
      ]);
    return gen({
      nodes: result.nodes.map((n) => ({ id: n.id, name: n.name, kind: n.kind })),
      links: result.links.map((l) => ({ source: l.source, target: l.target, value: Math.max(l.quantity.value, 0) })),
    });
  }, [result, width, narrow, left, right]);

  const path = sankeyLinkHorizontal<N, L>();

  return (
    <div ref={ref} className="w-full">
      {layout && (
        <svg width={width} height={H} role="img" aria-label={`Spannmålsflöden, ${result.unit}`} className="block">
          {layout.links.map((l: LL, i) => {
            const t = (l.target as LN).id;
            const c = linkColor(t);
            return (
              <path
                key={i}
                d={path(l) ?? undefined}
                fill="none"
                stroke={c.stroke}
                strokeOpacity={c.opacity}
                strokeWidth={Math.max(l.width ?? 0, 1)}
              >
                <title>{`${(l.source as LN).name} → ${(l.target as LN).name}: ${mass(l.value)}/år`}</title>
              </path>
            );
          })}
          {layout.nodes.map((n: LN) => {
            const isSource = (n.x0 ?? 0) < width / 2;
            const yMid = ((n.y0 ?? 0) + (n.y1 ?? 0)) / 2;
            return (
              <g key={n.id}>
                <rect
                  x={n.x0}
                  y={n.y0}
                  width={(n.x1 ?? 0) - (n.x0 ?? 0)}
                  height={Math.max((n.y1 ?? 0) - (n.y0 ?? 0), 1.5)}
                  fill={n.kind === "capitol" ? "var(--ember)" : "var(--ink)"}
                />
                <text
                  x={isSource ? (n.x0 ?? 0) - 8 : (n.x1 ?? 0) + 8}
                  y={yMid - 2 - (splitName(n.name).length - 1) * 15}
                  textAnchor={isSource ? "end" : "start"}
                  fontSize={narrow ? 11 : 13}
                  fill="var(--ink)"
                  className="font-sans"
                >
                  {splitName(n.name).map((line, j) => (
                    <tspan key={j} x={isSource ? (n.x0 ?? 0) - 8 : (n.x1 ?? 0) + 8} dy={j ? 15 : 0}>
                      {line}
                    </tspan>
                  ))}
                </text>
                <text
                  x={isSource ? (n.x0 ?? 0) - 8 : (n.x1 ?? 0) + 8}
                  y={yMid + 13}
                  textAnchor={isSource ? "end" : "start"}
                  fontSize={11}
                  fill="var(--coal)"
                  className="num"
                >
                  {mass(n.value ?? 0)}/år
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
