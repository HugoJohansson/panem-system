import type { Assumption, TornadoOutput } from "../generated/schema";
import { byUnit, intervalOnly } from "../format";
import { HandNote } from "../components/Hand";
import { useWidth } from "../hooks";

const ROW = 38;
const PAD = 10;

/**
 * Ett tornadodiagram. Varje stapel går mellan utfallet när antagandet är lågt och när det
 * är högt. Alla staplar är skrafferade, eftersom alla variationer kommer från antaganden.
 */
export function Tornado({ output, assumptions }: { output: TornadoOutput; assumptions: Map<string, Assumption> }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const values = output.bars.flatMap((b) => [b.output_at_low, b.output_at_high]).concat(output.base_value, output.interval_all.p05, output.interval_all.p95);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || Math.abs(hi) || 1;
  const narrow = width < 560;
  const labelW = narrow ? 0 : Math.min(270, width * 0.36);
  const plotL = labelW + 100;
  const plotR = width - 100;
  const x = (v: number) => plotL + ((v - lo) / span) * (plotR - plotL);
  const rowH = narrow ? ROW + 16 : ROW;
  const TOP = narrow ? 36 : 22;
  const H = output.bars.length * rowH + PAD * 2 + 18 + 46 + TOP;
  const brY = output.bars.length * rowH + PAD + 12 + TOP;
  const hatchId = `hatch-${output.output_id.replace(/\W/g, "-")}`;

  return (
    <div ref={ref} className="w-full">
      {width > 0 && (
        <svg width={width} height={H} role="img" aria-label={`Tornado: ${output.description}`} className="block">
          <defs>
            <pattern id={hatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill="var(--paper-2)" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="var(--ink-2)" strokeWidth="1.3" />
            </pattern>
          </defs>
          <line x1={x(output.base_value)} x2={x(output.base_value)} y1={TOP - 2} y2={H - 16} stroke="var(--ink)" strokeWidth={1} />
          <text x={x(output.base_value)} y={H - 2} textAnchor="middle" fontSize={11.5} className="num" fill="var(--ink)">
            bas {byUnit(output.base_value, output.unit)}
          </text>
          {output.bars.map((b, i) => {
            const a = assumptions.get(b.assumption_id);
            const top = TOP + PAD + i * rowH + (narrow ? 16 : 0);
            const x0 = x(Math.min(b.output_at_low, b.output_at_high));
            const x1 = x(Math.max(b.output_at_low, b.output_at_high));
            const lowIsLeft = b.output_at_low <= b.output_at_high;
            const label = a?.slider?.ui_label ?? a?.description ?? b.assumption_id;
            return (
              <g key={b.assumption_id}>
                <title>{`${a?.description ?? b.assumption_id}\nlåg (${a?.low}): ${byUnit(b.output_at_low, output.unit)}\nhög (${a?.high}): ${byUnit(b.output_at_high, output.unit)}`}</title>
                {narrow ? (
                  <text x={0} y={top - 4} fontSize={11} fill="var(--ink)" stroke="var(--paper)" strokeWidth={4} paintOrder="stroke">
                    {label}
                  </text>
                ) : (
                  <foreignObject x={0} y={top} width={labelW - 8} height={ROW}>
                    <div style={{ display: "flex", height: "100%", alignItems: "center", fontSize: 13.5, lineHeight: 1.1, color: "var(--ink)" }}>{label}</div>
                  </foreignObject>
                )}
                <rect x={x0} y={top + 7} width={Math.max(x1 - x0, 1.5)} height={ROW - 14} fill={`url(#${hatchId})`} stroke="var(--ink-2)" strokeWidth={0.8} />
                <text x={x0 - 6} y={top + ROW / 2} dy="0.32em" textAnchor="end" fontSize={10.5} className="num" fill="var(--ink-2)">
                  {byUnit(Math.min(b.output_at_low, b.output_at_high), output.unit)}
                  <tspan fontStyle="italic"> {lowIsLeft ? "L" : "H"}</tspan>
                </text>
                <text x={x1 + 6} y={top + ROW / 2} dy="0.32em" fontSize={10.5} className="num" fill="var(--ink-2)">
                  <tspan fontStyle="italic">{lowIsLeft ? "H" : "L"} </tspan>
                  {byUnit(Math.max(b.output_at_low, b.output_at_high), output.unit)}
                </text>
              </g>
            );
          })}
          {output.bars.length > 1 && (() => {
            const b = output.bars[0];
            const xa = x(Math.min(b.output_at_low, b.output_at_high));
            const xb = x(Math.max(b.output_at_low, b.output_at_high));
            const cx = narrow ? Math.max(xb - 40, plotL + 40) : (xa + xb) / 2;
            return <HandNote x={cx} y={narrow ? 22 : TOP + PAD - 2} text="viktigast!" anchor="middle" to={[cx + 22, narrow ? TOP + 2 : TOP + PAD + 8]} bend={0.3} />;
          })()}
          <g>
            <title>{`90 % av utfallen när alla antaganden varierar samtidigt: ${intervalOnly(output.interval_all, output.unit)}`}</title>
            <line x1={x(output.interval_all.p05)} x2={x(output.interval_all.p95)} y1={brY} y2={brY} stroke="var(--red)" strokeWidth={1.6} />
            <line x1={x(output.interval_all.p05)} x2={x(output.interval_all.p05)} y1={brY - 5} y2={brY + 5} stroke="var(--red)" strokeWidth={1.6} />
            <line x1={x(output.interval_all.p95)} x2={x(output.interval_all.p95)} y1={brY - 5} y2={brY + 5} stroke="var(--red)" strokeWidth={1.6} />
            <text x={x(output.interval_all.p05) - 6} y={brY} dy="0.32em" textAnchor="end" fontSize={10.5} className="num" fill="var(--ink-2)">
              {byUnit(output.interval_all.p05, output.unit)}
            </text>
            <text x={x(output.interval_all.p95) + 6} y={brY} dy="0.32em" fontSize={10.5} className="num" fill="var(--ink-2)">
              {byUnit(output.interval_all.p95, output.unit)}
            </text>
            <text x={(x(output.interval_all.p05) + x(output.interval_all.p95)) / 2} y={brY + 20} textAnchor="middle" fontSize={13} fontStyle="italic" fill="var(--ink)" stroke="var(--paper)" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke">
              90 % när allt varierar
            </text>
          </g>
        </svg>
      )}
    </div>
  );
}
