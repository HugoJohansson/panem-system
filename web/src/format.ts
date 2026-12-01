// Bara formatering och presentation. Inga modellformler.

const cache = new Map<string, Intl.NumberFormat>();
function nf(opts: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = JSON.stringify(opts);
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat("sv-SE", opts);
    cache.set(key, f);
  }
  return f;
}

export const pct = (x: number, digits = 2) =>
  nf({ style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(x);

export const int = (x: number) => nf({ maximumFractionDigits: 0 }).format(x);

export const num = (x: number, digits = 2) =>
  nf({ minimumFractionDigits: 0, maximumFractionDigits: digits }).format(x);

/** Procentenheter, t.ex. för standardfel: 0,0004 → "0,04 procentenheter" */
export const pp = (x: number, digits = 2) =>
  `${nf({ minimumFractionDigits: digits, maximumFractionDigits: digits }).format(x * 100)} procentenheter`;

/** Massa i kg visas i ton när det är stort. */
export function mass(kg: number): string {
  return Math.abs(kg) >= 10_000 ? `${int(kg / 1000)} t` : `${int(kg)} kg`;
}

export function byUnit(value: number, unit: string): string {
  switch (unit) {
    case "andel":
      return pct(value, 1);
    case "sannolikhet":
      return pct(value, 2);
    case "kg/år":
      return `${mass(value)}/år`;
    case "flagga":
      return value ? "ja" : "nej";
    default:
      return `${num(value, Math.abs(value) < 10 ? 3 : 0)} ${unit}`;
  }
}

export const LEVEL_SV: Record<string, string> = { low: "låg", base: "bas", high: "hög" };

export const PROFILE_NAME: Record<string, string> = {
  utan_tesserae: "Utan tesserae",
  katniss_lik: "Katniss-lik",
  gale_lik: "Gale-lik",
};

export const profileName = (id: string) => PROFILE_NAME[id] ?? id;

export const SEX_SV: Record<string, string> = { flicka: "flickornas skål", pojke: "pojkarnas skål" };

export const NODE_KIND_SV: Record<string, string> = {
  district: "producent",
  capitol: "Kapitolium",
  local_use: "förbrukning",
  loss: "svinn",
  external: "extern",
};
