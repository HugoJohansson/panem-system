import { Tornado } from "../charts/Tornado";
import { Figure } from "../components/Figure";
import { Section } from "../components/Section";
import { Sidenote } from "../components/Sidenote";
import { assumptionById, type Results } from "../data";
import { intervalOnly, withInterval } from "../format";

export function TornadoView({ results }: { results: Results }) {
  const { sources, tornado } = results;
  const byId = assumptionById(sources);
  return (
    <Section id="kanslighet" num={3} title="Känslighet och osäkerhet">
      <p className="lead">
        Den längsta stapeln är det antagande som är viktigast att få rätt. Där lönar det sig mest att leta efter bättre
        källor. Ett antagande i taget sätts till lågt respektive högt värde, medan alla andra står på bas.
        <Sidenote>
          Utfallen räknas analytiskt, utan Monte Carlo, så att slumpbrus inte syns som känslighet.
        </Sidenote>
      </p>
      <p>
        Staplarna visar ett antagande i taget. Den tunna hakparentesen under dem visar i stället var 90 % av utfallen
        hamnar när alla antaganden varierar samtidigt. Basvärdet kan ligga nära ena kanten av det intervallet, eftersom
        vissa intervall är ensidiga: ett antagande kan ha samma lågvärde som basvärde men ett högre högvärde.
        <Sidenote>
          Om två antaganden förstärker varandra syns det inte här. Diagrammet visar effekten av varje antagande för sig.
        </Sidenote>
      </p>
      {tornado.outputs.map((o, i) => (
        <div key={o.output_id}>
          <h3>{o.description}</h3>
          <p style={{ marginBottom: 0 }}>
            Bas <span className="num">{withInterval(o.base_value, null, o.unit)}</span>, och med alla antaganden samtidigt{" "}
            <span className="num">{intervalOnly(o.interval_all, o.unit)}</span>.
          </p>
          <Figure
            n={3 + i}
            id={`figur-${3 + i}`}
            caption="Tornadodiagram. Varje skrafferad stapel går mellan utfallet när antagandet är lågt (L) och högt (H). Alla staplar är skrafferade, eftersom alla variationer kommer från antaganden. Den röda hakparentesen är 90 % när allt varierar."
          >
            <Tornado output={o} assumptions={byId} />
          </Figure>
          {o.no_effect.length > 0 && (
            <p style={{ fontSize: "0.9rem", color: "var(--ink-2)" }}>
              <em>Påverkar inte utfallet:</em>{" "}
              {o.no_effect.map((id) => (byId.get(id)?.description ?? id).replace(/\.$/, "")).join("; ")}.
            </p>
          )}
        </div>
      ))}
    </Section>
  );
}
