import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ChapterNext } from "../components/ChapterNext";
import { CiteProvider } from "../components/Cite";
import { Dock } from "../components/Dock";
import { CHAPTER_IDS } from "../chapters";
import { prefersReducedMotion } from "../hooks";
import { sliders, type Levels, type Results } from "../data";
import { buildHash, levelsFromParams, parseHash, profileFromParams, writeHash } from "../url";
import { FlowsView } from "./FlowsView";
import { ReapingView } from "./ReapingView";
import { buildSourceList, SourcesView } from "./SourcesView";
import { Summary } from "./Summary";
import { TornadoView } from "./TornadoView";

/** Vilket kapitel en hash pekar på. Källänkar (#kalla-3) hör till källkapitlet, allt okänt till översikten. */
function chapterOfHash(hash: string): { chapter: string; anchor: string | null } {
  const { tab } = parseHash(hash);
  if (CHAPTER_IDS.includes(tab)) return { chapter: tab, anchor: null };
  if (tab.startsWith("kalla-")) return { chapter: "kallor", anchor: tab };
  return { chapter: "oversikt", anchor: null };
}

type ViewTransitionDoc = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<unknown> } };

/** Hela artikeln, ett kapitel i taget. Håller reglagelägena och synkar dem med URL:ens hash. */
export function Article({ results }: { results: Results }) {
  const { sources, reaping } = results;
  const rControls = useMemo(() => sliders(sources, "reaping"), [sources]);
  const fControls = useMemo(() => sliders(sources, "flows"), [sources]);
  const profileIds = reaping.scenarios[0]?.profiles.map((p) => p.profile_id) ?? [];

  const initial = useMemo(() => chapterOfHash(window.location.hash), []);
  const [chapter, setChapter] = useState(initial.chapter);
  /** Riktning för reservanimationen när View Transitions saknas. */
  const [enter, setEnter] = useState<"fwd" | "back" | null>(null);
  const [rLevels, setRLevels] = useState<Levels>(() => levelsFromParams(rControls, parseHash(window.location.hash).params));
  const [profile, setProfile] = useState(() => profileFromParams(profileIds, parseHash(window.location.hash).params));
  const [fLevels, setFLevels] = useState<Levels>(() => levelsFromParams(fControls, parseHash(window.location.hash).params));

  // Senaste värden för händelsehanterare som sitter kvar mellan renderingar.
  const live = useRef({ chapter, rLevels, profile, fLevels });
  live.current = { chapter, rLevels, profile, fLevels };
  const chapterRef = useRef(initial.chapter);
  const mainRef = useRef<HTMLElement>(null);

  const hashFor = useCallback(
    (id: string) => {
      const l = live.current;
      if (id === "skorden") return buildHash(id, rControls, l.rLevels, l.profile);
      if (id === "floden") return buildHash(id, fControls, l.fLevels);
      return `#${id}`;
    },
    [rControls, fControls],
  );

  const changeReaping = (levels: Levels, p: string) => {
    setRLevels(levels);
    setProfile(p);
    writeHash(buildHash("skorden", rControls, levels, p));
  };
  const changeFlows = (levels: Levels) => {
    setFLevels(levels);
    writeHash(buildHash("floden", fControls, levels));
  };

  const scrollToAnchor = (anchor: string | null) => {
    const el = anchor ? document.getElementById(anchor) : null;
    if (!el) return window.scrollTo(0, 0);
    el.scrollIntoView({ behavior: "auto", block: "start" });
    el.classList.add("hit");
    window.setTimeout(() => el.classList.remove("hit"), 2600);
  };

  /** Byt kapitel med riktningsmedveten övergång. Skriver aldrig hashen själv. */
  const show = useCallback((next: string, anchor: string | null, focus: boolean) => {
    const from = chapterRef.current;
    if (next === from) {
      if (anchor) scrollToAnchor(anchor);
      return;
    }
    const dir = CHAPTER_IDS.indexOf(next) > CHAPTER_IDS.indexOf(from) ? "fwd" : "back";
    chapterRef.current = next;
    const doc = document as ViewTransitionDoc;
    const useApi = !prefersReducedMotion() && !!doc.startViewTransition;
    const swap = () => {
      flushSync(() => {
        setChapter(next);
        setEnter(prefersReducedMotion() || useApi ? null : dir);
      });
      scrollToAnchor(anchor);
      if (focus) mainRef.current?.focus({ preventScroll: true });
    };
    if (useApi) {
      const root = document.documentElement;
      root.dataset.dir = dir;
      const t = doc.startViewTransition!(swap);
      void t.finished.finally(() => {
        if (root.dataset.dir === dir) delete root.dataset.dir;
      });
    } else {
      swap();
    }
  }, []);

  /** Från dockan, korten och sammanfattningen: ny historikpost och byt kapitel. */
  const goTo = useCallback(
    (id: string) => {
      if (id === chapterRef.current) {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
        return;
      }
      history.pushState(null, "", hashFor(id));
      show(id, null, true);
    },
    [hashFor, show],
  );

  // Inläsning, bakåt/framåt och inklistrade länkar. pushState utlöser inte hashchange, så ingen loop.
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const onHash = () => {
      const { tab, params } = parseHash(window.location.hash);
      const { chapter: next, anchor } = chapterOfHash(window.location.hash);
      if (tab === "skorden") {
        setRLevels(levelsFromParams(rControls, params));
        setProfile(profileFromParams(profileIds, params));
      } else if (tab === "floden") {
        setFLevels(levelsFromParams(fControls, params));
      }
      show(next, anchor, false);
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onHash);
    // Första gången: vänta tills layouten (diagram, typsnitt) har satt sig innan vi hoppar till en källpost.
    let t = 0;
    if (initial.anchor) {
      const jump = () => scrollToAnchor(initial.anchor);
      t = window.setTimeout(jump, 60);
      void document.fonts?.ready.then(jump);
    }
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onHash);
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Piltangenter byter kapitel, men aldrig i inmatningar, reaktiva tal eller med modifierare.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"], .rn, [role="slider"]')) return;
      const i = CHAPTER_IDS.indexOf(chapterRef.current) + (e.key === "ArrowRight" ? 1 : -1);
      if (i < 0 || i >= CHAPTER_IDS.length) return;
      e.preventDefault();
      goTo(CHAPTER_IDS[i]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo]);

  const cites = useMemo(() => new Map(buildSourceList(sources).map((e) => [e.id, { n: e.n, rule: e.rule }])), [sources]);
  const blockers = sources.release_blockers.length;

  return (
    <CiteProvider value={cites}>
      <div className="page article fade-in">
        <main ref={mainRef} tabIndex={-1} className={`chapter${enter ? ` enter-${enter}` : ""}`} key={chapter}>
          {chapter === "oversikt" && (
            <>
              <header className="title-block">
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
              <Summary results={results} onGo={goTo} />
            </>
          )}
          {chapter === "skorden" && <ReapingView results={results} levels={rLevels} profileId={profile} onChange={changeReaping} />}
          {chapter === "floden" && <FlowsView results={results} levels={fLevels} onChange={changeFlows} />}
          {chapter === "kanslighet" && <TornadoView results={results} />}
          {chapter === "kallor" && <SourcesView results={results} />}
          <ChapterNext current={chapter} onGo={goTo} />
          <footer className="page-foot">
            Ett fanprojekt som modellerar världen i The Hunger Games. Inga citat ur böckerna.{" "}
            <a href="https://github.com/HugoJohansson/panem-system">Källkod och data på GitHub</a>.
          </footer>
        </main>
      </div>
      <Dock current={chapter} onGo={goTo} />
    </CiteProvider>
  );
}
