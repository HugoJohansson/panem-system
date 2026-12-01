import { useCallback, useEffect, useMemo, useState } from "react";
import { CiteProvider } from "../components/Cite";
import { Toc, type TocItem } from "../components/Toc";
import { prefersReducedMotion } from "../hooks";
import { sliders, type Levels, type Results } from "../data";
import { buildHash, levelsFromParams, parseHash, profileFromParams, writeHash } from "../url";
import { FlowsView } from "./FlowsView";
import { ReapingView } from "./ReapingView";
import { buildSourceList, SourcesView } from "./SourcesView";
import { Summary } from "./Summary";
import { TornadoView } from "./TornadoView";

const SECTIONS: TocItem[] = [
  { id: "skorden", title: "Skörden" },
  { id: "floden", title: "Spannmål" },
  { id: "kanslighet", title: "Känslighet och osäkerhet" },
  { id: "kallor", title: "Metod och källor" },
];
const IDS = SECTIONS.map((s) => s.id);

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
}

/** Hela artikeln. Håller reglagelägena och synkar dem med URL:ens hash. */
export function Article({ results }: { results: Results }) {
  const { sources, reaping } = results;
  const rControls = useMemo(() => sliders(sources, "reaping"), [sources]);
  const fControls = useMemo(() => sliders(sources, "flows"), [sources]);
  const profileIds = reaping.scenarios[0]?.profiles.map((p) => p.profile_id) ?? [];

  const [rLevels, setRLevels] = useState<Levels>(() => levelsFromParams(rControls, parseHash(window.location.hash).params));
  const [profile, setProfile] = useState(() => profileFromParams(profileIds, parseHash(window.location.hash).params));
  const [fLevels, setFLevels] = useState<Levels>(() => levelsFromParams(fControls, parseHash(window.location.hash).params));

  const changeReaping = (levels: Levels, p: string) => {
    setRLevels(levels);
    setProfile(p);
    writeHash(buildHash("skorden", rControls, levels, p));
  };
  const changeFlows = (levels: Levels) => {
    setFLevels(levels);
    writeHash(buildHash("floden", fControls, levels));
  };

  /** Hoppa till ett avsnitt och skriv dess hash, med det avsnittets nuvarande reglagelägen. */
  const goTo = useCallback(
    (id: string) => {
      scrollToSection(id);
      if (id === "skorden") writeHash(buildHash(id, rControls, rLevels, profile));
      else if (id === "floden") writeHash(buildHash(id, fControls, fLevels));
      else writeHash(`#${id}`);
    },
    [rControls, rLevels, profile, fControls, fLevels],
  );

  // Vid inläsning och när hashen ändras utifrån: läs avsnittets parametrar och scrolla dit.
  useEffect(() => {
    const apply = (scroll: boolean) => {
      const { tab, params } = parseHash(window.location.hash);
      if (tab === "skorden") {
        setRLevels(levelsFromParams(rControls, params));
        setProfile(profileFromParams(profileIds, params));
      } else if (tab === "floden") {
        setFLevels(levelsFromParams(fControls, params));
      }
      if (scroll && IDS.includes(tab)) scrollToSection(tab);
    };
    const onHash = () => apply(true);
    window.addEventListener("hashchange", onHash);
    // Första gången: vänta tills layouten (diagram, typsnitt) har satt sig, och scrolla utan animation.
    const tab = parseHash(window.location.hash).tab;
    let t = 0;
    if (IDS.includes(tab)) {
      const jump = () => document.getElementById(tab)?.scrollIntoView({ behavior: "auto", block: "start" });
      t = window.setTimeout(jump, 60);
      void document.fonts?.ready.then(jump);
    }
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cites = useMemo(() => new Map(buildSourceList(sources).map((e) => [e.id, { n: e.n, rule: e.rule }])), [sources]);
  const blockers = sources.release_blockers.length;

  return (
    <CiteProvider value={cites}>
      <div className="page article fade-in">
        <header className="page-title title-block">
          <h1>Panem som system</h1>
          <p className="subtitle">En utforskbar modell av skörden, spannmålen och osäkerheten</p>
          <p className="byline">Arbetsversion · alla tal beräknade i Python</p>
          {blockers > 0 && (
            <p className="draft-note">
              <span className="num">{blockers}</span> kanonvärden är ännu inte kontrollerade mot böckerna.{" "}
              <a
                href="#kallor"
                onClick={(e) => {
                  e.preventDefault();
                  goTo("kallor");
                }}
              >
                Se källorna
              </a>
            </p>
          )}
        </header>
        <div className="page-toc">
          <Toc items={SECTIONS} onGo={goTo} />
        </div>
        <main className="page-body">
          <Summary results={results} onGo={goTo} />
          <ReapingView results={results} levels={rLevels} profileId={profile} onChange={changeReaping} />
          <FlowsView results={results} levels={fLevels} onChange={changeFlows} />
          <TornadoView results={results} />
          <SourcesView results={results} />
          <footer className="sec" style={{ borderTop: "1px solid var(--rule)", marginTop: "3rem", fontSize: "0.92rem", color: "var(--ink-2)" }}>
            Ett fanprojekt som modellerar världen i The Hunger Games. Inga citat ur böckerna.{" "}
            <a href="https://github.com/HugoJohansson/panem-system">Källkod och data på GitHub</a>.
          </footer>
        </main>
      </div>
    </CiteProvider>
  );
}
