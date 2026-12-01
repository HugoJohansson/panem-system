import { Sankey } from "../charts/Sankey";
import { Cite } from "../components/Cite";
import { Figure } from "../components/Figure";
import { CopyLinkButton, LabelTag } from "../components/parts";
import { ReactiveNumber } from "../components/ReactiveNumber";
import { Section } from "../components/Section";
import { Sidenote } from "../components/Sidenote";
import { findScenario, sliders, type Levels, type Results } from "../data";
import { byUnit, mass, NODE_KIND_SV, num, withInterval } from "../format";

export function FlowsView({
  results,
  levels,
  onChange,
}: {
  results: Results;
  levels: Levels;
  onChange: (levels: Levels) => void;
}) {
  const { sources, flows } = results;
  const controls = sliders(sources, "flows");
  const ctl = (id: string) => {
    const a = controls.find((c) => c.id === id);
    return a ? <ReactiveNumber assumption={a} level={levels[id]} onChange={(l) => onChange({ ...levels, [id]: l })} /> : null;
  };
  const scenario = findScenario(flows.scenarios, levels);
  if (!scenario) return <p>Scenariot saknas i flows.json.</p>;
  const ind = (id: string) => scenario.indicators.find((i) => i.id === id);
  const fmt = (i: ReturnType<typeof ind>) => (i ? withInterval(i.quantity.value, i.quantity.interval, i.unit) : "–");

  return (
    <Section id="floden" num={2} title="Spannmål">
      <p className="lead">
        Distrikt 9 (spannmål) och 11 (jordbruk) producerar för Kapitolium <Cite ids={["district.9", "district.11"]} />.
        Allt som produceras måste ta vägen någonstans: till Kapitolium, tillbaka till distrikten eller förloras som svinn.
        Varje nod i flödet kontrolleras i Python (se Tabell 3).
        <Sidenote>
          Spannmålen till D12 i form av tesserae är lika med antalet tesserae i skördemodellen gånger ransonen. Här räknas
          skördens antaganden på basnivå.
        </Sidenote>
      </p>
      <p>
        Kanon ger inga siffror för mängderna. Därför är varje tal här <LabelTag label="harlett" /> ur{" "}
        <LabelTag label="antagande" />. Lita på andelarna mer än på tonnagen, eftersom tonnagen främst beror på hur stort
        Panem antas vara.
      </p>

      <p className="sentence">
        Anta att varje person i distrikten producerar {ctl("flows.grain_output_per_capita")} kg spannmål per år, att
        Kapitolium tar {ctl("flows.capitol_share")} av det, och att en tessera motsvarar {ctl("flows.tessera_grain_kg")} kg
        spannmål per år.
      </p>
      <p className="result" aria-live="polite">
        Då täcker tesserae <span className="mark num">{fmt(ind("d12.tessera_coverage"))}</span> av D12:s spannmålsbehov, och
        efter Kapitoliums andel och svinn finns <span className="num">{fmt(ind("districts.grain_per_capita"))}</span> kvar
        per distriktsinvånare.
        <Sidenote>
          Talet före parentesen är basfallet. Parentesen visar var 90 % av utfallen hamnar när antagandena utanför de blå
          talen varierar inom sina låg–hög-intervall (triangelfördelning med toppen vid bas). Skördens antaganden varierar
          också. Bara de numeriska antagandena ingår, inte de strukturella.
        </Sidenote>
      </p>
      <CopyLinkButton />

      <Figure
        n={2}
        id="figur-2"
        caption="Spannmålsflöden per år. Bredden på varje band motsvarar mängden. Flödet till Kapitolium är rött. Flödet av tesserae till D12 är litet men ritas i svart eftersom det kopplar ihop modellerna."
      >
        <Sankey result={scenario} />
      </Figure>

      <Figure
        kind="tabell"
        n={2}
        id="tabell-2"
        wide={false}
        caption="Nyckeltal för det valda scenariot. Parentesen är 5–95 % när övriga antaganden varierar."
      >
        <table className="tbl">
          <thead>
            <tr>
              <th>Nyckeltal</th>
              <th className="r">Värde</th>
            </tr>
          </thead>
          <tbody>
            {scenario.indicators.map((i) => (
              <tr key={i.id}>
                <td>{i.description}</td>
                <td className="num r" style={i.id === "d12.tesserae_exceed_allocation" && i.quantity.value ? { color: "var(--red)" } : undefined}>
                  <i>{i.quantity.interval ? withInterval(i.quantity.value, i.quantity.interval, i.unit) : byUnit(i.quantity.value, i.unit)}</i>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Figure>

      <Figure
        kind="tabell"
        n={3}
        id="tabell-3"
        wide={false}
        caption={
          <>
            Balanskontroll. Residual = inflöde + produktion − utflöde − förbrukning, och ska vara 0 i varje nod.
          </>
        }
      >
        <table className="tbl">
          <thead>
            <tr>
              <th>Nod</th>
              <th>Typ</th>
              <th className="r">Flöde</th>
              <th className="r">Residual</th>
            </tr>
          </thead>
          <tbody>
            {scenario.nodes.map((n) => {
              const link = scenario.links.find((l) => l.target === n.id);
              return (
                <tr key={n.id}>
                  <td>{n.name}</td>
                  <td style={{ color: "var(--ink-2)" }}>{NODE_KIND_SV[n.kind] ?? n.kind}</td>
                  <td className="num r">
                    <i>{link ? `${mass(link.quantity.value)}/år` : "källa"}</i>
                  </td>
                  <td className="num r">{num(n.balance_residual, 6)} kg</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Figure>
    </Section>
  );
}
