import { useEffect, useState } from "react";
import { Banner } from "./components/parts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui";
import { parseHash } from "./url";
import { loadResults, type Results } from "./data";
import { FlowsView } from "./views/FlowsView";
import { ReapingView } from "./views/ReapingView";
import { SourcesView } from "./views/SourcesView";
import { Summary } from "./views/Summary";
import { TornadoView } from "./views/TornadoView";

const TABS = ["skorden", "floden", "kanslighet", "kallor"] as const;
type Tab = (typeof TABS)[number];

function initialTab(): Tab {
  const h = parseHash(window.location.hash).tab;
  return (TABS as readonly string[]).includes(h) ? (h as Tab) : "skorden";
}

export function App() {
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>(initialTab);

  useEffect(() => {
    loadResults().then(setResults, (e: Error) => setError(e.message));
    const onHash = () => setTab(initialTab());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = (t: Tab) => {
    setTab(t);
    history.replaceState(null, "", `#${t}`);
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      {results && <Banner count={results.sources.release_blockers.length} onShowSources={() => go("kallor")} />}
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <header className="grid grid-cols-12 gap-x-8 pt-10 pb-6">
          <div className="col-span-12 md:col-span-3">
            <div className="eyebrow">Register · utkast</div>
          </div>
          <div className="col-span-12 md:col-span-9">
            <h1 className="font-narrow text-4xl leading-none font-bold tracking-tight sm:text-5xl">Panem som system</h1>
            <p className="mt-3 max-w-prose text-lg text-coal">
              Skörden, spannmålsflödena och hur mycket svaren beror på våra egna antaganden. Allt är beräknat i Python
              och varje tal är märkt med var det kommer ifrån.
            </p>
          </div>
        </header>

        {error && (
          <p className="border-t border-ember py-6 text-ember">
            Kunde inte läsa resultaten: {error}. Kör <code>python build.py</code> och sedan <code>npm run dev</code>.
          </p>
        )}
        {!results && !error && <p className="py-10 text-coal">Läser resultat …</p>}

        {results && <Summary results={results} />}

        {results && (
          <Tabs value={tab} onValueChange={(v) => go(v as Tab)}>
            <TabsList aria-label="Moduler">
              <TabsTrigger value="skorden">Skörden</TabsTrigger>
              <TabsTrigger value="floden">Flöden</TabsTrigger>
              <TabsTrigger value="kanslighet">Känslighet</TabsTrigger>
              <TabsTrigger value="kallor">Källor</TabsTrigger>
            </TabsList>
            <TabsContent value="skorden">
              <ReapingView results={results} />
            </TabsContent>
            <TabsContent value="floden">
              <FlowsView results={results} />
            </TabsContent>
            <TabsContent value="kanslighet">
              <TornadoView results={results} />
            </TabsContent>
            <TabsContent value="kallor">
              <SourcesView results={results} />
            </TabsContent>
          </Tabs>
        )}

        <footer className="mt-12 grid grid-cols-12 gap-x-8 border-t border-ink py-6 text-sm text-coal">
          <div className="col-span-12 md:col-span-3 eyebrow">Om projektet</div>
          <div className="col-span-12 md:col-span-9">
            Ett fanprojekt som modellerar världen i The Hunger Games. Inga citat ur böckerna.{" "}
            <a href="https://github.com/HugoJohansson/panem-system">Källkod och data på GitHub</a>.
          </div>
        </footer>
      </div>
    </div>
  );
}
