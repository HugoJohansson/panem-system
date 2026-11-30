# panem-system

Panem modellerat som system:
1. **Skörden**: sannolikheten att en person dras, givet ålder och tesserae. Den räknas analytiskt och kontrolleras med Monte Carlo.
2. **Resursflöden** från distrikten till Kapitolium, uppställda som massbalans per vara.
3. **Känslighetsanalys** som tornadodiagram (ett antagande i taget).

Projektet arbetar i faser. Varje fas avslutas med granskning, och nästa fas börjar inte förrän användaren har godkänt.

## Status

- **Fas 0 klar** (2026-11-30): datakontrakt, YAML-data, schemaexport och tester.
- **Nästa: fas 1 (motorn).** Beslut och plan finns i [docs/fas-1.md](docs/fas-1.md). Läs den först.
- Designriktningen för fas 2 finns i [docs/design.md](docs/design.md).

## Arkitektur, inte förhandlingsbar

- **All beräkning sker i Python** (`engine/`). Webben (`web/`) läser bara `results/*.json`. Reglagen väljer bland förberäknade scenarier. Ingen formel porteras till TypeScript.
- **`engine/models.py` är den enda källan** för datakontraktet. `python -m engine.export_schema` skriver `schema/schema.json`, och TS-typerna genereras ur den med json-schema-to-typescript. Redigera aldrig schema.json eller de genererade TS-typerna för hand. Testet `test_schema_json_up_to_date` fäller ett schema som inte är i fas med modellerna.
- **Varje resultatfil** innehåller `meta` (`RunMeta`): seed, sha256 över `data/*.yaml`, git-commit och `git_dirty`. Ingen tidsstämpel, så att samma indata ger byte-identisk utdata.
- **`build.py --release`** (fas 1) ska misslyckas om `CanonFile.release_blockers()` inte är tom eller om `git_dirty` är true. Vanliga byggen varnar bara.

## Etiketter och källor

Varje värde har en etikett:

| etikett | var | betydelse |
|---|---|---|
| `kanon` | data/canon.yaml | står i romanerna |
| `bimaterial` | data/canon.yaml | filmer, Capitol.PN eller wiki utan bokstöd |
| `antagande` | data/assumptions.yaml | vårt val, med low/base/high och motivering |
| `harlett` | results/*.json, `derived_history` | uträknat ur ovanstående, med `sources` som pekar på id |

- Kanon har `status: preliminar | verifierad`. **`verifierad` kräver komplett `book_ref` (bok, kapitel, sida, utgåva).** Det kontrolleras i modellen.
- Bimaterial får inte ha `book_ref`. Om det finns i boken är det kanon.
- `web_source.accessed: null` betyder att länken inte är kontrollerad.
- **Ingen boktext i repot.** Regler skrivs med egna ord (fältet `rule` har max 300 tecken). Inga citat, inte ens korta.
- Enum-värden skrivs på svenska men utan å, ä och ö (`harlett`, `preliminar`). Fältnamn skrivs på engelska.

## Skördens definitioner

- Per år: `p_t = n_t / N_t`, där `n_t` är personens lotter och `N_t` summan av lotterna i **samma könsskål** i samma distrikt.
- Kumulativt för 12–18 år: `P = 1 − Π_{t=12..18} (1 − n_t/N_t)`. Förutsätter oberoende dragningar (`reaping.struct.independent_years`).
- Lotter (kanon, preliminärt): `n(ålder) = (ålder − 11) + Σ tesserae tagna t.o.m. det året`. Testfallen Katniss 20, Gale 42 och Madge 5 ska gå igenom.
- Modellen mäter att bli **dragen**, inte att bli tribut (frivilliga ingår inte).
- Monte Carlo är en kontroll av den analytiska lösningen, med samma seed varje gång.

## Scenariobudget

- Bara antaganden med `slider` blir reglage. Max 3 reglage och 27 scenarier per modul (konstanter i `engine/models.py`).
- Alla numeriska antaganden ingår i tornadon, oavsett om de har reglage.
- Strukturella antaganden (`structural:`) saknar siffror och ingår inte i tornadon, men visas i webben.

## Kommandon

```sh
python3 -m venv .venv && .venv/bin/pip install -e '.[dev]'
.venv/bin/python -m engine.export_schema          # skriv schema/schema.json
.venv/bin/python -m engine.export_schema --check  # avsluta med kod 1 om schemat är inaktuellt
.venv/bin/pytest
```

## Mappar

```
docs/       fas-1.md (beslut och plan), design.md (webbdesign)
data/       canon.yaml, assumptions.yaml (indata, versionerade)
engine/     models.py (kontrakt), data.py (inläsning), export_schema.py. Motorn byggs i fas 1.
schema/     schema.json (genererad)
tests/      pytest
results/    *.json (genererade av motorn, läses av webben)
web/        React + TS + Vite + Tailwind (fas 2+)
```

## Arbetssätt

- Användaren vill ha **förklaring av varje designval** och vill att Claude **säger emot** när något är fel tänkt.
- Lägg inte till nya kanonvärden utan källa. Om du är osäker: `status: preliminar` och en `note`.
- Ändra inte `MAX_SCENARIOS_PER_MODULE` utan att fråga.
