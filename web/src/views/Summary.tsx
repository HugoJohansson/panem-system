import type { ReactNode } from "react";
import { Sidenote } from "../components/Sidenote";
import { assumptionById, defaultLevels, findScenario, sliders, type Results } from "../data";
import { int, withInterval } from "../format";

function Finding({ children, tab, label, onGo }: { children: ReactNode; tab: string; label: string; onGo: (id: string) => void }) {
  return (
    <li>
      {children} (
      <a
        href={`#${tab}`}
        onClick={(e) => {
          e.preventDefault();
          onGo(tab);
        }}
        className="more"
      >
        {label}
      </a>
      )
    </li>
  );
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1).replace(/\.$/, "");

/** Sammanfattningen i papperets stil. Samma uppslag som tidigare, inga beräkningar. */
export function Summary({ results, onGo }: { results: Results; onGo: (id: string) => void }) {
  const { sources, reaping, flows, tornado } = results;
  const rs = findScenario(reaping.scenarios, defaultLevels(sliders(sources, "reaping")));
  const fs = findScenario(flows.scenarios, defaultLevels(sliders(sources, "flows")));
  if (!rs || !fs) return null;

  const lastRow = (id: string) => {
    const p = rs.profiles.find((x) => x.profile_id === id);
    return p?.rows[p.rows.length - 1];
  };
  const risk = (id: string) => {
    const r = lastRow(id);
    return r ? withInterval(r.p_cumulative.value, r.p_cumulative.interval, "sannolikhet") : "–";
  };
  const first = rs.profiles[0]?.rows[0]?.age;
  const last = lastRow("katniss_lik")?.age;

  const out = tornado.outputs.find((o) => o.output_id === "reaping.p_cumulative.katniss_lik");
  const assumptions = assumptionById(sources);
  const top = out?.bars[0];
  const topDesc = top ? assumptions.get(top.assumption_id)?.description : undefined;
  const popIdx = out ? out.bars.findIndex((b) => b.assumption_id === "reaping.population_d12") : -1;
  const popNoEffect = out?.no_effect.includes("reaping.population_d12");

  const ind = (id: string) => fs.indicators.find((i) => i.id === id);
  const cov = ind("d12.tessera_coverage");
  const pc = ind("districts.grain_per_capita");
  const fmt = (i: typeof cov) => (i ? withInterval(i.quantity.value, i.quantity.interval, i.unit) : "–");

  return (
    <aside className="abstract" aria-labelledby="abstract-h">
      <h2 id="abstract-h">Sammanfattning</h2>
      <ul>
        <Finding tab="skorden" label="se kapitel 1" onGo={onGo}>
          En Katniss-lik flicka i D12 löper <span className="num mark">{risk("katniss_lik")}</span> risk att dras minst en
          gång mellan {first} och {last} år. Utan tesserae: <span className="num">{risk("utan_tesserae")}</span>. Gale-lik:{" "}
          <span className="num">{risk("gale_lik")}</span>.
          <Sidenote>
            Talet före parentesen är basfallet. Parentesen visar var 90 % av utfallen hamnar när antagandena varierar.
          </Sidenote>
        </Finding>
        <Finding tab="skorden" label="se kapitel 1" onGo={onGo}>
          Tesserae ger mat men kostar lotter: vid {last} år har en Katniss-lik profil{" "}
          <span className="num">{lastRow("katniss_lik") ? int(lastRow("katniss_lik")!.entries) : "–"}</span> lotter i
          skålen, mot <span className="num">{lastRow("utan_tesserae") ? int(lastRow("utan_tesserae")!.entries) : "–"}</span>{" "}
          utan tesserae.
        </Finding>
        <Finding tab="kanslighet" label="se kapitel 3" onGo={onGo}>
          Det antagande som påverkar risken mest är: {topDesc ? lower(topDesc) : "–"}.{" "}
          {popNoEffect
            ? "Befolkningen i D12 påverkar inte risken."
            : popIdx >= 0 && out
              ? `Befolkningen i D12 kommer på plats ${popIdx + 1} av ${out.bars.length}.`
              : ""}
          <Sidenote>
            Gränserna beror på hur vi antar att värdena fördelar sig mellan lågt och högt. Slutsatserna står sig med andra
            rimliga val, men gränserna flyttar sig något.
          </Sidenote>
        </Finding>
        <Finding tab="floden" label="se kapitel 2" onGo={onGo}>
          Tesserae täcker <span className="num">{fmt(cov)}</span> av D12:s spannmålsbehov. Efter Kapitoliums andel finns{" "}
          <span className="num">{fmt(pc)}</span> spannmål kvar till distrikten.
        </Finding>
      </ul>
    </aside>
  );
}
