import { Tornado } from "../charts/Tornado";
import { MarginNote, Section } from "../components/parts";
import { assumptionById, type Results } from "../data";

export function TornadoView({ results }: { results: Results }) {
  const { sources, tornado } = results;
  const byId = assumptionById(sources);
  return (
    <>
      <Section
        eyebrow="Modul 3"
        title="Känslighet: vilka antaganden avgör svaret?"
        margin={
          <>
            <MarginNote title="Metod">
              Ett antagande i taget sätts till lågt respektive högt värde, medan alla andra står på bas. Utfallen räknas
              analytiskt, utan Monte Carlo, så att slumpbrus inte syns som känslighet.
            </MarginNote>
            <MarginNote title="Begränsning">
              Om två antaganden förstärker varandra syns det inte här. Diagrammet visar effekten av varje antagande för
              sig.
            </MarginNote>
          </>
        }
      >
        <p className="max-w-prose">
          Den längsta stapeln är det antagande som är viktigast att få rätt. Där lönar det sig mest att leta efter
          bättre källor. L och H anger utfallet när antagandet står på lågt respektive högt värde.
        </p>
      </Section>
      {tornado.outputs.map((o) => (
        <Section
          key={o.output_id}
          title={o.description}
          margin={
            o.no_effect.length > 0 && (
              <MarginNote title="Påverkar inte utfallet">
                <ul className="space-y-1">
                  {o.no_effect.map((id) => (
                    <li key={id}>{byId.get(id)?.description ?? id}</li>
                  ))}
                </ul>
              </MarginNote>
            )
          }
        >
          <Tornado output={o} assumptions={byId} />
        </Section>
      ))}
    </>
  );
}
