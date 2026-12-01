// Laddar results/*.json och väljer bland förberäknade scenarier. Här räknas ingenting.
import type {
  Assumption,
  FlowResultFile,
  ReapingResultFile,
  Scenario,
  SourcesFile,
  TornadoResultFile,
} from "./generated/schema";

export type Level = "low" | "base" | "high";
export type Module = "reaping" | "flows";
export type Levels = Record<string, Level>;

export interface Results {
  sources: SourcesFile;
  reaping: ReapingResultFile;
  flows: FlowResultFile;
  tornado: TornadoResultFile;
}

export const RESULT_FILES = ["sources", "reaping", "flows", "tornado"] as const;

async function get<T>(name: string, onFileLoaded?: (name: string) => void): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${name}.json`);
  if (!res.ok) throw new Error(`${name}.json: HTTP ${res.status}`);
  const json = (await res.json()) as T;
  onFileLoaded?.(name);
  return json;
}

/** onFileLoaded anropas med filens namn (utan .json) när just den filen har lästs. */
export async function loadResults(onFileLoaded?: (name: string) => void): Promise<Results> {
  const [sources, reaping, flows, tornado] = await Promise.all([
    get<SourcesFile>("sources", onFileLoaded),
    get<ReapingResultFile>("reaping", onFileLoaded),
    get<FlowResultFile>("flows", onFileLoaded),
    get<TornadoResultFile>("tornado", onFileLoaded),
  ]);
  return { sources, reaping, flows, tornado };
}

/** Antaganden som har reglage i en modul, i samma ordning som i Python (sorterade efter id). */
export function sliders(sources: SourcesFile, module: Module): Assumption[] {
  return sources.assumptions.assumptions
    .filter((a) => a.module === module && a.slider !== null)
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function defaultLevels(assumptions: Assumption[]): Levels {
  return Object.fromEntries(
    assumptions.map((a) => {
      const levels = a.slider!.levels as Level[];
      return [a.id, levels.includes("base") ? "base" : levels[0]];
    }),
  );
}

/** Slår upp scenariot vars reglagelägen matchar. Ingen interpolering. */
export function findScenario<T extends { scenario: Scenario }>(list: T[], levels: Levels): T | undefined {
  return list.find((item) =>
    Object.entries(item.scenario.levels).every(([id, level]) => levels[id] === level),
  );
}

export function assumptionById(sources: SourcesFile): Map<string, Assumption> {
  return new Map(sources.assumptions.assumptions.map((a) => [a.id, a]));
}
