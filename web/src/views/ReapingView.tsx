import { CumulativeChart } from "../charts/CumulativeChart";
import { Cite } from "../components/Cite";
import { Figure } from "../components/Figure";
import { Math as Tex } from "../components/Math";
import { CopyLinkButton, LabelTag } from "../components/parts";
import { ReactiveNumber } from "../components/ReactiveNumber";
import { Section } from "../components/Section";
import { Sidenote } from "../components/Sidenote";
import { findScenario, sliders, type Levels, type Results } from "../data";
import { int, intervalOnly, pct, pp, profileName, withInterval } from "../format";

const SEX_WORD: Record<string, string> = { flicka: "flicka", pojke: "pojke" };
const SEX_BOWL: Record<string, string> = { flicka: "flickornas skål", pojke: "pojkarnas skål" };

export function ReapingView({
  results,
  levels,
  profileId,
  onChange,
}: {
  results: Results;
  levels: Levels;
  profileId: string;
  onChange: (levels: Levels, profile: string) => void;
}) {
  const { sources, reaping } = results;
  const controls = sliders(sources, "reaping");
  const ctl = (id: string) => {
    const a = controls.find((c) => c.id === id);
    return a ? <ReactiveNumber assumption={a} level={levels[id]} onChange={(l) => onChange({ ...levels, [id]: l }, profileId)} /> : null;
  };
  const scenario = findScenario(reaping.scenarios, levels);
  if (!scenario) return <p>Scenariot saknas i reaping.json.</p>;
  const profile = scenario.profiles.find((p) => p.profile_id === profileId) ?? scenario.profiles[0];
  const meta = sources.profiles.profiles.find((p) => p.id === profile.profile_id);
  const mc = profile.monte_carlo;
  const first = profile.rows[0].age;
  const last = profile.rows[profile.rows.length - 1];

  return (
    <Section id="skorden" num={1} title="Skörden">
      <p className="lead">
        Varje barn mellan {first} och {last.age} år har sitt namn i skålen, en gång det första året och en gång till för
        varje år därefter <Cite ids={["reaping.min_age", "reaping.max_age", "reaping.base_entries_added_per_year"]} />. Den
        som tar tesserae, en årsranson spannmål och olja per familjemedlem, får en extra lott per tessera, och lotterna
        ligger kvar <Cite ids={["tessera.entries_per_tessera", "tessera.entries_carry_over"]} />. Flickor och pojkar dras
        ur var sin skål.
        <Sidenote>Modellen mäter sannolikheten att ens lott dras. Frivilliga tas inte med, så det är att bli dragen, inte att bli tribut.</Sidenote>
      </p>
      <p>
        Per år är sannolikheten att dras personens lotter delat med alla lotter i samma skål. Sannolikheten att dras minst
        en gång under hela tiden följer om dragningarna olika år antas vara oberoende:
      </p>
      <Tex display tex="p_t = \frac{n_t}{N_t}" label="p index t är lika med n index t delat med N index t" />
      <Tex
        display
        tex={`P = 1 - \\prod_{t=${first}}^{${last.age}} \\left(1 - p_t\\right)`}
        label={`P är lika med ett minus produkten av ett minus p index t, för t från ${first} till ${last.age}`}
      />
      <p>
        Här är <Tex tex="n_t" /> personens lotter och <Tex tex="N_t" /> summan av lotterna i samma skål det året.
        <Sidenote>
          <Tex tex="N_t" /> är ett förväntat värde: personens egna lotter plus de förväntade lotterna från alla andra i
          skålen.
        </Sidenote>{" "}
        Lotterna följer regeln nedan, där <Tex tex="a" /> är åldern och <Tex tex="k" /> antalet lotter per tessera.{" "}
        <Cite ids={["test.katniss", "test.gale", "test.madge"]} />
      </p>
      <Tex display tex={String.raw`n(a) = (a - 11) + k \cdot \text{tesserae-år}`} label="n av a är lika med a minus elva plus k gånger tesserae-år" />
      <p>
        Hur många tesserae-år en person har samlat beror på hur många som tar tesserae. Det vet vi inte, så vi prövar olika
        antaganden.
      </p>

      <p className="sentence">
        Anta att D12 har {ctl("reaping.population_d12")} invånare, att {ctl("reaping.tesserae_uptake_share")} av de valbara
        barnen tar tesserae och att varje sådant hushåll tar {ctl("reaping.tesserae_per_taker")} tesserae per år.
        <Sidenote>
          Klicka på ett blått tal, eller dra det åt sidan, för att byta antagande. Varje läge är ett scenario som redan har
          räknats ut i Python ({reaping.scenarios.length} st). Ingenting räknas i webbläsaren.
        </Sidenote>
      </p>

      <p className="profile-pick" role="group" aria-label="Profil">
        Profil:{" "}
        {scenario.profiles.map((p, i) => {
          const lr = p.rows[p.rows.length - 1];
          return (
            <span key={p.profile_id}>
              {i > 0 && <span className="pp-sep" aria-hidden>·</span>}
              <button
                type="button"
                className="pp-btn"
                aria-pressed={p.profile_id === profile.profile_id}
                onClick={() => onChange(levels, p.profile_id)}
              >
                {profileName(p.profile_id)}
                <span className="pp-sub num">{pct(lr.p_cumulative.value)}</span>
              </button>
            </span>
          );
        })}
      </p>

      <p className="result" aria-live="polite">
        Då löper en {SEX_WORD[profile.sex] ?? profile.sex} i profilen {profileName(profile.profile_id)}{" "}
        <span className="mark num">{withInterval(last.p_cumulative.value, last.p_cumulative.interval, "sannolikhet")}</span>{" "}
        risk att dras minst en gång mellan {first} och {last.age} år.
        <Sidenote>
          Talet före parentesen är basfallet. Parentesen visar var 90 % av utfallen hamnar när de antaganden som inte styrs
          av de blå talen varierar inom sina låg–hög-intervall (triangelfördelning med toppen vid bas). Den gäller bara de
          numeriska antagandena, inte de strukturella.
        </Sidenote>
      </p>
      <CopyLinkButton />

      <Figure
        n={1}
        id="figur-1"
        caption={
          <>
            Kumulativ sannolikhet att dras, {first}–{last.age} år, per profil. Den valda profilen är röd, med ett band som
            visar var 90 % av utfallen hamnar när övriga antaganden varierar.
          </>
        }
      >
        <CumulativeChart profiles={scenario.profiles} selected={profile.profile_id} onSelect={(id) => onChange(levels, id)} />
      </Figure>
      <p style={{ fontSize: "0.92rem" }}>
        {meta?.description} Räknas i {SEX_BOWL[profile.sex] ?? profile.sex}. <span style={{ color: "var(--ink-2)" }}>(<LabelTag label="harlett" />)</span>
      </p>

      <Figure
        kind="tabell"
        n={1}
        id="tabell-1"
        wide={false}
        caption={
          <>
            År för år för profilen {profileName(profile.profile_id)}. Kursiva tal är härledda.
            <Sidenote>
              Kontroll med Monte Carlo: {int(mc.draws)} simulerade liv, där hushållen och lotterna slumpas, ger{" "}
              <span className="num">{pct(mc.p_cumulative)}</span> ± <span className="num">{pp(mc.std_error)}</span>.
              Avvikelsen mot det analytiska svaret är <span className="num">{pp(mc.analytic_gap)}</span>. 90 % av de
              simulerade distrikten ligger mellan <span className="num">{pct(mc.spread_p05)}</span> och{" "}
              <span className="num">{pct(mc.spread_p95)}</span>, så slumpen i vilka hushåll som tar tesserae spelar liten
              roll jämfört med antagandena.
            </Sidenote>
          </>
        }
      >
        <table className="tbl">
          <thead>
            <tr>
              <th>Ålder</th>
              <th className="r">
                <Tex tex="n_t" /> lotter
              </th>
              <th className="r">
                <Tex tex="N_t" /> i skålen
              </th>
              <th className="r">
                <Tex tex="p_t" />
              </th>
              <th className="r">
                <Tex tex="P" /> hittills
              </th>
              <th className="r hidden sm:table-cell">90 %-intervall</th>
            </tr>
          </thead>
          <tbody>
            {profile.rows.map((r) => (
              <tr key={r.age}>
                <td className="num">{r.age}</td>
                <td className="num r">{r.entries}</td>
                <td className="num r">
                  <i>{int(r.bowl_total.value)}</i>
                </td>
                <td className="num r">
                  <i>{pct(r.p_year.value, 3)}</i>
                </td>
                <td className="num r" style={r.age === last.age ? { fontWeight: 600 } : undefined}>
                  <i>{pct(r.p_cumulative.value)}</i>
                  {r.p_cumulative.interval && (
                    <span className="block text-[0.72rem] sm:hidden" style={{ color: "var(--ink-2)" }}>
                      ({intervalOnly(r.p_cumulative.interval, "sannolikhet")})
                    </span>
                  )}
                </td>
                <td className="num r hidden sm:table-cell" style={{ color: "var(--ink-2)" }}>
                  <i>{r.p_cumulative.interval ? `(${intervalOnly(r.p_cumulative.interval, "sannolikhet")})` : "–"}</i>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Figure>
    </Section>
  );
}
