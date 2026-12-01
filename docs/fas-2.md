# Fas 2: webben

Byggd 2026-12-01. Användaren bad om att "göra klart så mycket som går". Kanon verifieras löpande
under cirka 1–2 månader, och sidan publiceras under tiden med en banderoll (B11).

## Beslut

- **B12. shadcn/ui utan CLI.** shadcn är kod man kopierar in: Radix-primitiver plus Tailwind-klasser.
  Reglage och flikar ligger i `web/src/components/ui.tsx`, direkt på `@radix-ui/react-slider` och
  `@radix-ui/react-tabs`, med egen stil. Ingen annan shadcn-komponent används.
- **B13. Samma base överallt** (`/panem-system/`), både lokalt och på Pages. Annars skiljer sig
  sökvägarna mellan dev, preview och produktion.
- **B14. Genererade filer checkas inte in:** `web/src/generated/schema.ts` (ur schema.json) och
  `web/public/data/*.json` (kopior av results/). `npm run dev` och `npm run build` genererar båda.
- **B15. Scenarier slås upp genom att jämföra reglagelägen**, inte genom att bygga id-strängen i
  TypeScript. Formatet för scenario-id finns då bara i Python.
- **B16. CI** (`.github/workflows/pages.yml`): pytest, kontroll av schemat, `build.py`,
  webbygget och publicering på Pages vid varje push till main.
- **B17. Webben räknar ingenting.** Den slår bara upp värden och formaterar dem (procent, ton,
  svenska decimaltecken). Även nyckeltal som "är tesserae större än D12:s del?" räknas i Python.
- **B18. Ett register, inte en dashboard.** Designen följer `docs/design.md`. Mörkt läge följer
  systemets inställning.

- **B19. Delbara länkar:** `#<flik>?<antagande-id>=<low|base|high>&profil=<id>` (`web/src/url.ts`).
  Värden som är standard utelämnas. Ogiltiga parametrar faller tillbaka på standard. `replaceState`
  används, så att webbläsarhistoriken inte fylls. Byte av flik nollställer den andra flikens parametrar.

## Vyer

| flik | innehåll |
|---|---|
| Skörden | 3 reglage (18 scenarier), kumulativ sannolikhet för 3 profiler, år-för-år-tabell, Monte Carlo-kontroll |
| Flöden | 3 reglage (27 scenarier), Sankey för spannmål, nyckeltal, balanskontroll per nod |
| Känslighet | 3 tornadodiagram, antaganden utan effekt listade |
| Källor | kanon, bimaterial, distrikt, testfall, antaganden, strukturella antaganden, profiler, byggets härkomst |

## Kvar / kända brister

- Mobil (390 px), surfplatta (768 px) och ljust läge granskades 2026-12-01 med skärmbilder från
  headless Chrome. Tornadons smala läge rättades. Riktig pekskärm och andra webbläsare är inte testade.
- Breda tabeller under Källor kan scrollas i sidled på mobil, men det syns inte tydligt.
- Resultatfilerna skrivs som kompakt JSON sedan 2026-12-01 (reaping.json cirka 570 kB, gzip 34 kB).
- Flöden och Känslighet granskades i ljust läge 2026-12-01. En riktig telefon återstår och görs av
  användaren vid tillfälle.
