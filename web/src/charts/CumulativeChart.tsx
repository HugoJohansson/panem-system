import type { ProfileResult } from "../generated/schema";
import { intervalOnly, pct, profileName } from "../format";
import { HandNote } from "../components/Hand";
import { useWidth } from "../hooks";

const H = 300;
const M = { top: 16, right: 124, bottom: 36, left: 52 };

/** Nästa "jämna" värde uppåt för y-axeln (1, 2 eller 5 · 10^k), så att femtedelarna blir jämna. */
function niceCeil(x: number): number {
  if (x <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(x));
  for (const m of [1, 2, 5, 10]) if (m * p >= x) return m * p;
  return 10 * p;
}

/** Kumulativ sannolikhet per ålder, en linje per profil. Den valda profilen ritas i accentfärgen. */
export function CumulativeChart({
  profiles,
  selected,
  onSelect,
}: {
  profiles: ProfileResult[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const ages = profiles[0].rows.map((r) => r.age);
  const sel = profiles.find((p) => p.profile_id === selected) ?? profiles[0];
  const yMax = niceCeil(
    Math.max(
      ...profiles.flatMap((p) => p.rows.map((r) => r.p_cumulative.value)),
      ...sel.rows.map((r) => r.p_cumulative.interval?.p95 ?? 0),
    ),
  );
  const band = sel.rows.every((r) => r.p_cumulative.interval) ? sel.rows : null;
  const w = Math.max(width, 280);
  const right = w < 480 ? 96 : M.right;
  const x = (age: number) => M.left + ((age - ages[0]) / (ages[ages.length - 1] - ages[0])) * (w - M.left - right);
  const y = (v: number) => M.top + (1 - v / yMax) * (H - M.top - M.bottom);
  const yTicks = [0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => f * yMax);

  // Den valda profilen ritas sist, så att den hamnar överst.
  const ordered = [...profiles].sort((a, b) => Number(a.profile_id === selected) - Number(b.profile_id === selected));

  // Etiketter vid linjeslut. Om två ligger för nära varandra flyttas de isär.
  const ends = ordered
    .map((p) => ({ id: p.profile_id, y: y(p.rows[p.rows.length - 1].p_cumulative.value), v: p.rows[p.rows.length - 1].p_cumulative.value }))
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 30) ends[i].y = ends[i - 1].y + 30;
  const endY = new Map(ends.map((e) => [e.id, e]));

  return (
    <div ref={ref} className="w-full">
      {width > 0 && (
        <svg width={w} height={H} role="img" aria-label="Kumulativ sannolikhet att dras, per ålder och profil" className="block">
          {yTicks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={w - right} y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--ink)" : "var(--rule)"} strokeWidth={t === 0 ? 1 : 0.6} />
              <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="num" fontSize={11} fill="var(--ink-2)">
                {pct(t, t === 0 ? 0 : 1)}
              </text>
            </g>
          ))}
          {ages.map((a) => (
            <text key={a} x={x(a)} y={H - M.bottom + 18} textAnchor="middle" className="num" fontSize={11} fill="var(--ink-2)">
              {a}
            </text>
          ))}
          <text x={w - right} y={H - 4} textAnchor="end" fontSize={13} fill="var(--ink-2)" className="sc">
            ålder
          </text>
          {band && (
            <path
              d={
                band.map((r, i) => `${i ? "L" : "M"}${x(r.age)},${y(r.p_cumulative.interval!.p95)}`).join("") +
                [...band].reverse().map((r) => `L${x(r.age)},${y(r.p_cumulative.interval!.p05)}`).join("") +
                "Z"
              }
              fill="var(--red)"
              fillOpacity={0.16}
              stroke="none"
            >
              <title>90 % av utfallen när övriga antaganden varierar</title>
            </path>
          )}
          {ordered.map((p) => {
            const on = p.profile_id === selected;
            const d = p.rows.map((r, i) => `${i ? "L" : "M"}${x(r.age)},${y(r.p_cumulative.value)}`).join("");
            const end = endY.get(p.profile_id)!;
            const last = p.rows[p.rows.length - 1];
            return (
              <g key={p.profile_id} onClick={() => onSelect(p.profile_id)} className="cursor-pointer">
                <path d={d} fill="none" stroke={on ? "var(--red)" : "var(--ink-2)"} strokeWidth={on ? 2.5 : 1.4} />
                {p.rows.map((r) => (
                  <circle key={r.age} cx={x(r.age)} cy={y(r.p_cumulative.value)} r={on ? 3.2 : 2.2} fill={on ? "var(--red)" : "var(--ink-2)"} />
                ))}
                <line x1={x(last.age) + 4} x2={x(last.age) + 10} y1={y(last.p_cumulative.value)} y2={end.y} stroke="var(--rule)" />
                <text x={x(last.age) + 12} y={end.y - 2} fontSize={14} fontStyle="italic" fill={on ? "var(--ink)" : "var(--ink-2)"}>
                  {profileName(p.profile_id)}
                </text>
                <text x={x(last.age) + 12} y={end.y + 12} fontSize={11} className="num" fill={on ? "var(--red)" : "var(--ink-2)"}>
                  {pct(end.v)}
                </text>
                {on && last.p_cumulative.interval && (
                  <text x={x(last.age) + 12} y={end.y + 25} fontSize={10.5} className="num" fill="var(--ink-2)">
                    ({intervalOnly(last.p_cumulative.interval, "sannolikhet")})
                  </text>
                )}
              </g>
            );
          })}
          <HandNote
            x={x(sel.rows[sel.rows.length - 1].age) - 140}
            y={y(sel.rows[sel.rows.length - 1].p_cumulative.value) + 52}
            text={`${profileName(sel.profile_id)}, ${sel.rows[sel.rows.length - 1].age} år`}
            to={[x(sel.rows[sel.rows.length - 1].age) - 7, y(sel.rows[sel.rows.length - 1].p_cumulative.value) + 6]}
            anchor="start"
            bend={-0.2}
          />
        </svg>
      )}
    </div>
  );
}
