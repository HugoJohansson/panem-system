import { useEffect, useState } from "react";
import { Sankey } from "../charts/Sankey";
import { CopyLinkButton, LabelTag, LevelSlider, MarginNote, Section } from "../components/parts";
import { findScenario, sliders, type Levels, type Results } from "../data";
import { buildHash, levelsFromParams, parseHash, writeHash } from "../url";
import { byUnit, mass, NODE_KIND_SV, num, withInterval } from "../format";

export function FlowsView({ results }: { results: Results }) {
  const { sources, flows } = results;
  const controls = sliders(sources, "flows");
  const fromHash = () => levelsFromParams(controls, parseHash(window.location.hash).params);
  const [levels, setLevels] = useState<Levels>(fromHash);
  useEffect(() => {
    const onHash = () => setLevels(fromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const update = (next: Levels) => {
    setLevels(next);
    writeHash(buildHash("floden", controls, next));
  };
  const scenario = findScenario(flows.scenarios, levels);
  if (!scenario) return <p className="py-8 text-ember">Scenariot saknas i flows.json.</p>;

  return (
    <>
      <Section
        eyebrow="Modul 2"
        title="Spannmål: vart tar skörden vägen?"
        margin={
          <>
            <MarginNote title="Massbalans">
              Allt som produceras i D9 och D11 måste ta vägen någonstans: till Kapitolium, tillbaka till distrikten eller
              förloras som svinn. Varje nod kontrolleras i Python (se tabellen nedan).
            </MarginNote>
            <MarginNote title="Koppling till skörden">
              Spannmålen till D12 i form av tesserae är lika med antalet tesserae i skördemodellen gånger ransonen. Här
              räknas skördens antaganden på basnivå.
            </MarginNote>
          </>
        }
      >
        <p className="mb-6 max-w-prose">
          Kanon säger att distrikten producerar för Kapitolium, men ger inga siffror. Därför är varje tal här{" "}
          <LabelTag label="harlett" /> ur <LabelTag label="antagande" />. Lita på andelarna mer än på tonnagen, eftersom
          tonnagen främst beror på hur stort Panem antas vara.
        </p>
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {controls.map((a) => (
            <LevelSlider key={a.id} assumption={a} level={levels[a.id]} onChange={(l) => update({ ...levels, [a.id]: l })} />
          ))}
        </div>
        <CopyLinkButton />
      </Section>

      <Section
        title="Flöden per år"
        margin={
          <>
          <MarginNote title="Nyckeltal">
            <dl className="space-y-2">
              {scenario.indicators.map((i) => (
                <div key={i.id}>
                  <dt>{i.description}</dt>
                  <dd className={`num italic ${i.id === "d12.tesserae_exceed_allocation" && i.quantity.value ? "text-ember" : "text-ink"}`}>
                    {i.quantity.interval ? withInterval(i.quantity.value, i.quantity.interval, i.unit) : byUnit(i.quantity.value, i.unit)}
                  </dd>
                </div>
              ))}
            </dl>
          </MarginNote>
          <MarginNote title="Parentesen">
            Talet före parentesen är basfallet. Parentesen visar var 90 % av utfallen hamnar när antagandena utanför
            reglagen varierar inom sina låg–hög-intervall (triangelfördelning med toppen vid bas). Reglagen står kvar på
            ditt val, men skördens antaganden varierar också. Bara de numeriska antagandena ingår, inte de strukturella.
          </MarginNote>
          </>
        }
      >
        <Sankey result={scenario} />
        <p className="mt-2 text-xs text-coal">
          Bredden på varje band motsvarar mängden. Flödet till Kapitolium är markerat med rött. Flödet av tesserae till
          D12 är litet men ritas i svart, eftersom det kopplar ihop modellerna.
        </p>
      </Section>

      <Section
        title="Balanskontroll"
        margin={<MarginNote>Residual = inflöde + produktion − utflöde − förbrukning. Ska vara 0 i varje nod.</MarginNote>}
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-ink text-left text-[0.72rem] font-narrow font-bold uppercase tracking-wide text-coal">
                <th className="py-1.5 pr-4">Nod</th>
                <th className="py-1.5 pr-4">Typ</th>
                <th className="py-1.5 pr-4 text-right">Flöde</th>
                <th className="py-1.5 pr-4 text-right">Residual</th>
              </tr>
            </thead>
            <tbody>
              {scenario.nodes.map((n) => {
                const link = scenario.links.find((l) => l.target === n.id);
                return (
                  <tr key={n.id} className="border-b border-rule">
                    <td className="py-1.5 pr-4 font-sans">{n.name}</td>
                    <td className="py-1.5 pr-4 text-coal">{NODE_KIND_SV[n.kind] ?? n.kind}</td>
                    <td className="num py-1.5 pr-4 text-right italic">{link ? `${mass(link.quantity.value)}/år` : "källa"}</td>
                    <td className="num py-1.5 pr-4 text-right">{num(n.balance_residual, 6)} kg</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </>
  );
}
