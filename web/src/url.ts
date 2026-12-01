// Läser och skriver reglagelägen i URL:ens hash: #<flik>?<antagande-id>=<läge>&profil=<id>
// Ren sträng- och uppslagslogik, ingen modellberäkning.
import type { Assumption } from "./generated/schema";
import type { Level, Levels } from "./data";
import { defaultLevels } from "./data";

export const DEFAULT_PROFILE = "katniss_lik";

export interface HashState {
  tab: string;
  params: URLSearchParams;
}

export function parseHash(hash: string): HashState {
  const raw = hash.replace(/^#/, "");
  const q = raw.indexOf("?");
  return {
    tab: q === -1 ? raw : raw.slice(0, q),
    params: new URLSearchParams(q === -1 ? "" : raw.slice(q + 1)),
  };
}

/** Läget för varje reglage ur URL:en. Okända nycklar och ogiltiga lägen ger standardläget. */
export function levelsFromParams(controls: Assumption[], params: URLSearchParams): Levels {
  const levels = defaultLevels(controls);
  for (const a of controls) {
    const v = params.get(a.id);
    if (v !== null && (a.slider!.levels as string[]).includes(v)) levels[a.id] = v as Level;
  }
  return levels;
}

export function profileFromParams(profileIds: string[], params: URLSearchParams): string {
  const v = params.get("profil");
  return v !== null && profileIds.includes(v) ? v : DEFAULT_PROFILE;
}

/** Hash för en flik med bara de värden som avviker från standard. */
export function buildHash(
  tab: string,
  controls: Assumption[],
  levels: Levels,
  profile?: string,
): string {
  const defaults = defaultLevels(controls);
  const params = new URLSearchParams();
  for (const a of controls) if (levels[a.id] !== defaults[a.id]) params.set(a.id, levels[a.id]);
  if (profile !== undefined && profile !== DEFAULT_PROFILE) params.set("profil", profile);
  const s = params.toString();
  return s ? `#${tab}?${s}` : `#${tab}`;
}

export function writeHash(hash: string): void {
  history.replaceState(null, "", hash);
}
