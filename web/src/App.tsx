import { useEffect, useState } from "react";
import { Loading, type LoadPhase } from "./components/Loading";
import { loadResults, type Results } from "./data";
import { prefersReducedMotion } from "./hooks";
import { Article } from "./views/Article";

const MIN_MS = 700;
const RISE_MS = 1900;

export function App() {
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Set<string>>(new Set());
  const [phase, setPhase] = useState<LoadPhase>("loading");
  const [minDone, setMinDone] = useState(prefersReducedMotion);

  useEffect(() => {
    loadResults((name) => setLoaded((s) => new Set(s).add(name))).then(setResults, (e: Error) => setError(e.message));
    const t = window.setTimeout(() => setMinDone(true), MIN_MS);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (phase !== "loading" || !results || !minDone) return;
    setPhase(prefersReducedMotion() ? "ready" : "rising");
  }, [phase, results, minDone]);

  useEffect(() => {
    if (phase !== "rising") return;
    const t = window.setTimeout(() => setPhase("ready"), RISE_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

  if (phase === "ready" && results) return <Article results={results} />;
  return <Loading loaded={loaded} phase={phase} error={error} />;
}
