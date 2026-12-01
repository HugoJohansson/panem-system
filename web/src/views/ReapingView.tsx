import { useEffect, useState } from "react";
import { CumulativeChart } from "../charts/CumulativeChart";
import { CopyLinkButton, LabelTag, LevelSlider, MarginNote, Section } from "../components/parts";
import { findScenario, sliders, type Levels, type Results } from "../data";
import { buildHash, levelsFromParams, parseHash, profileFromParams, writeHash } from "../url";
import { intervalOnly, int, pct, pp, profileName, SEX_SV, withInterval } from "../format";

export function ReapingView({ results }: { results: Results }) {
  const { sources, reaping } = results;
  const controls = sliders(sources, "reaping");
  const profileIds = reaping.scenarios[0]?.profiles.map((p) => p.profile_id) ?? [];
  const fromHash = () => {
    const { params } = parseHash(window.location.hash);
    return { levels: levelsFromParams(controls, params), profile: profileFromParams(profileIds, params) };
  };
  const [levels, setLevels] = useState<Levels>(() => fromHash().levels);
  const [selected, setSelected] = useState(() => fromHash().profile);
  useEffect(() => {
    const onHash = () => {
      const s = fromHash();
      setLevels(s.levels);
      setSelected(s.profile);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const update = (nextLevels: Levels, nextProfile: string) => {
    setLevels(nextLevels);
    setSelected(nextProfile);
    writeHash(buildHash("skorden", controls, nextLevels, nextProfile));
  };
  const scenario = findScenario(reaping.scenarios, levels);
  if (!scenario) return <p className="py-8 text-ember">Scenariot saknas i reaping.json.</p>;
  const profile = scenario.profiles.find((p) => p.profile_id === selected) ?? scenario.profiles[0];
  const meta = sources.profiles.profiles.find((p) => p.id === profile.profile_id);
  const mc = profile.monte_carlo;
  const last = profile.rows[profile.rows.length - 1];
  const ages = `${profile.rows[0].age}–${last.age}`;

  return (
    <>
      <Section
        eyebrow="Modul 1"
        title="Skörden: hur troligt är det att just du dras?"
        margin={
          <>
            <MarginNote title="Så fungerar reglagen">
              Varje läge motsvarar ett scenario som redan har räknats ut i Python ({reaping.scenarios.length} st). Ingenting
              räknas i webbläsaren.
            </MarginNote>
            <MarginNote title="Etiketter">
              <div className="flex flex-wrap gap-1.5">
                <LabelTag label="kanon" /> <LabelTag label="bimaterial" /> <LabelTag label="harlett" />{" "}
                <LabelTag label="antagande" />
              </div>
            </MarginNote>
          </>
        }
      >
        <p className="mb-6 max-w-prose">
          Varje barn mellan {profile.rows[0].age} och {last.age} år har lotter i skålen, en till för varje år. Den som
          tar tesserae, en årsranson spannmål och olja per familjemedlem, får en extra lott per tessera, och lotterna
          ligger kvar. Flickor och pojkar dras ur var sin skål.
        </p>
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {controls.map((a) => (
            <LevelSlider
              key={a.id}
              assumption={a}
              level={levels[a.id]}
              onChange={(l) => update({ ...levels, [a.id]: l }, selected)}
            />
          ))}
        </div>
        <CopyLinkButton />
      </Section>

      <Section
        title={`Kumulativ sannolikhet, ${ages} år`}
        margin={
          <>
            <MarginNote title="Definition">
              <p className="num text-[0.8rem] text-ink">
                p<sub>t</sub> = n<sub>t</sub> / N<sub>t</sub>
              </p>
              <p className="mb-2">
                n<sub>t</sub> är personens lotter, N<sub>t</sub> alla lotter i samma könsskål det året.
              </p>
              <p className="num text-[0.8rem] text-ink">
                P = 1 − Π (1 − p<sub>t</sub>)
              </p>
              <p>Sannolikheten att dras minst en gång. Förutsätter att dragningarna olika år är oberoende.</p>
            </MarginNote>
            <MarginNote title="Parentesen">
              <p>
                Talet före parentesen är basfallet. Parentesen visar var 90 % av utfallen hamnar när de antaganden som
                inte styrs av reglagen varierar inom sina låg–hög-intervall (triangelfördelning med toppen vid bas). Den
                gäller bara de numeriska antagandena, inte de strukturella.
              </p>
            </MarginNote>
            <MarginNote title="Dragen, inte tribut">
              Modellen mäter sannolikheten att ens lott dras. Frivilliga tas inte med.
            </MarginNote>
          </>
        }
      >
        <div className="mb-3 flex flex-wrap gap-2">
          {scenario.profiles.map((p) => (
            <button
              key={p.profile_id}
              type="button"
              onClick={() => update(levels, p.profile_id)}
              className={`cursor-pointer border px-2.5 py-1 font-sans text-sm ${
                p.profile_id === profile.profile_id ? "border-ember text-ink" : "border-rule text-coal hover:border-ink"
              }`}
            >
              {profileName(p.profile_id)}
            </button>
          ))}
        </div>
        <p className="mb-3 max-w-prose font-sans text-[1.05rem] leading-snug text-ink">
          <span className="font-semibold">{profileName(profile.profile_id)}:</span>{" "}
          <span className="num text-ember">{withInterval(last.p_cumulative.value, last.p_cumulative.interval, "sannolikhet")}</span>{" "}
          risk att dras minst en gång mellan {profile.rows[0].age} och {last.age} år.
        </p>
        <CumulativeChart profiles={scenario.profiles} selected={profile.profile_id} onSelect={(id) => update(levels, id)} />
        <p className="mt-2 text-sm text-coal">
          <LabelTag label="harlett" /> <span className="italic">{meta?.description}</span> Räknas i {SEX_SV[profile.sex]}.
        </p>
      </Section>

      <Section
        title={`År för år: ${profileName(profile.profile_id)}`}
        margin={
          <MarginNote title="Kontroll med Monte Carlo">
            <p>
              {int(mc.draws)} simulerade liv, där hushållen och lotterna slumpas:{" "}
              <span className="num text-ink">{pct(mc.p_cumulative)}</span> ±{" "}
              <span className="num">{pp(mc.std_error)}</span>.
            </p>
            <p className="mt-1">
              Avvikelse mot det analytiska svaret: <span className="num">{pp(mc.analytic_gap)}</span>.
            </p>
            <p className="mt-1">
              90 % av de simulerade distrikten ligger mellan <span className="num">{pct(mc.spread_p05)}</span> och{" "}
              <span className="num">{pct(mc.spread_p95)}</span>. Slumpen i vilka hushåll som tar tesserae spelar alltså
              liten roll jämfört med antagandena.
            </p>
          </MarginNote>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-ink text-left">
                {["Ålder", "Egna lotter nₜ", "Lotter i skålen Nₜ", "Detta år pₜ", "Hittills P", "90 %-intervall"].map((h, i) => (
                  <th key={h} className={`py-1.5 pr-4 font-narrow font-bold uppercase tracking-wide text-coal text-[0.72rem] ${i ? "text-right" : ""} ${i === 5 ? "hidden sm:table-cell" : ""}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {profile.rows.map((r) => (
                <tr key={r.age} className="border-b border-rule">
                  <td className="num py-1.5 pr-4">{r.age}</td>
                  <td className="num py-1.5 pr-4 text-right">{r.entries}</td>
                  <td className="num py-1.5 pr-4 text-right italic">{int(r.bowl_total.value)}</td>
                  <td className="num py-1.5 pr-4 text-right italic">{pct(r.p_year.value, 3)}</td>
                  <td className={`num py-1.5 pr-4 text-right italic ${r.age === last.age ? "text-ember" : ""}`}>
                    {pct(r.p_cumulative.value)}
                    {r.p_cumulative.interval && (
                      <span className="block whitespace-nowrap text-[0.72rem] font-normal text-coal sm:hidden">
                        ({intervalOnly(r.p_cumulative.interval, "sannolikhet")})
                      </span>
                    )}
                  </td>
                  <td className="num hidden py-1.5 pr-4 text-right italic text-coal whitespace-nowrap sm:table-cell">
                    {r.p_cumulative.interval ? `(${intervalOnly(r.p_cumulative.interval, "sannolikhet")})` : "–"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-coal">
          Kursiva tal är härledda. Nₜ är ett förväntat värde: personens egna lotter plus de förväntade lotterna från
          alla andra i skålen.
        </p>
      </Section>
    </>
  );
}
