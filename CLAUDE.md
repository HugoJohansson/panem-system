# panem-system

Panem modellerat som system:
1. **Skörden**: sannolikheten att en person dras, givet ålder och tesserae. Den räknas analytiskt och kontrolleras med Monte Carlo.
2. **Resursflöden** från distrikten till Kapitolium, uppställda som massbalans per vara.
3. **Känslighetsanalys** som tornadodiagram (ett antagande i taget).

Projektet arbetar i faser. Varje fas avslutas med granskning, och nästa fas börjar inte förrän användaren har godkänt.

## Status

- **Fas 0 klar** (2026-11-30): datakontrakt, YAML-data, schemaexport och tester.
- **Fas 1 klar** (2026-12-01), väntar på granskning: motorn (skörd, Monte Carlo, spannmålsflöden, tornado) och `build.py`. Beslut B1–B10 finns i [docs/fas-1.md](docs/fas-1.md).
- **Fas 2 klar** (2026-12-01): webben, CI och publicering på GitHub Pages. Beslut B12–B18 och kända brister finns i [docs/fas-2.md](docs/fas-2.md).
- **Fas 3 klar** (2026-12-01): osäkerhetsintervall, "tal (p05–p95)". Beslut B20–B25 finns i [docs/fas-3.md](docs/fas-3.md).
- **Allt utom läsningen är klart** (2026-12-01).
- **Pågår (dec 2026 – jan/feb 2027):** användaren läser böckerna, verifierar kanon i `data/canon.yaml` enligt [docs/lasguide.md](docs/lasguide.md) och för fyndlogg i [docs/fynd.md](docs/fynd.md).
- **Nästa: revision.** När användaren säger att läsningen är klar: läs `docs/fynd.md`, snäva in `low/base/high` i `data/assumptions.yaml` (med motivering och sidhänvisning), ändra modellen om kanon säger emot den, uppdatera `docs/fas-3.md` med nya intervall, och föreslå en release-tagg när CI:s "Releasestatus" säger klar. Mekaniska delar (att föra in många värden, visuell QA) kan Sonnet göra.
- Sidan: https://hugojohansson.github.io/panem-system/ (uppdateras vid varje push till main).
- Designriktningen för fas 2 finns i [docs/design.md](docs/design.md).

## Arkitektur, inte förhandlingsbar

- **All beräkning sker i Python** (`engine/`). Webben (`web/`) läser bara `results/*.json`. Reglagen väljer bland förberäknade scenarier. Ingen formel porteras till TypeScript.
- **`engine/models.py` är den enda källan** för datakontraktet. `python -m engine.export_schema` skriver `schema/schema.json`, och TS-typerna genereras ur den med json-schema-to-typescript. Redigera aldrig schema.json eller de genererade TS-typerna för hand. Testet `test_schema_json_up_to_date` fäller ett schema som inte är i fas med modellerna.
- **Varje resultatfil** innehåller `meta` (`RunMeta`): seed, sha256 över `data/*.yaml`, git-commit och `git_dirty`. Ingen tidsstämpel, så att samma indata ger byte-identisk utdata.
- **`build.py --release`** misslyckas om `CanonFile.release_blockers()` inte är tom, om git är dirty eller om schemat är inaktuellt. Vanliga byggen varnar bara.
- **Publicering (B11):** GitHub Pages publiceras från det vanliga bygget, även med preliminär kanon. Webben visar då en banderoll om preliminära källor, styrd av `release_blockers` i `results/sources.json`. `--release` märker en helt verifierad version.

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
- Osäkerhet: talet är basscenariot, parentesen är 5–95 % när antagandena slumpas (triangel low/base/high, oberoende). Per scenario hålls reglagen fasta, och i tornadons `interval_all` slumpas allt. Formeln finns bara i `analytic_arrays` och `grain_balance`, som fungerar för både tal och vektorer.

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
.venv/bin/python build.py                         # results/*.json (varnar för preliminär kanon)
.venv/bin/python build.py --release               # vägrar vid preliminär kanon, dirty git eller inaktuellt schema
cd web && npm install && npm run dev              # genererar TS-typer, kopierar results/, startar Vite (/panem-system/)
cd web && npm run build                           # samma sak plus typkontroll och produktionsbygge
```

## Mappar

```
docs/       fas-1.md, fas-2.md, fas-3.md (beslut), design.md (webbdesign), lasguide.md (verifiering av kanon),
            fynd.md (användarens fyndlogg från läsningen)
data/       canon.yaml, assumptions.yaml, profiles.yaml (indata, versionerade)
engine/     models.py (kontrakt), rules.py (regler ur kanon), reaping.py, montecarlo.py,
            flows.py, tornado.py, uncertainty.py (intervall), params.py (scenarier), hashing.py,
            build.py, export_schema.py
build.py    tunt skal runt engine/build.py
scripts/    distribution_robustness.py (robusthetstest av fördelningsvalet, körs för hand)
schema/     schema.json (genererad)
tests/      pytest
results/    sources/reaping/flows/tornado.json (genererade, gitignorerade, läses av webben)
web/        React + TS + Vite + Tailwind. src/generated/ och public/data/ genereras och checkas inte in
.github/    workflows/pages.yml: test, bygge och publicering på Pages
```

## Arbetssätt

- Användaren vill ha **förklaring av varje designval** och vill att Claude **säger emot** när något är fel tänkt.
- Lägg inte till nya kanonvärden utan källa. Om du är osäker: `status: preliminar` och en `note`.
- Ändra inte `MAX_SCENARIOS_PER_MODULE` utan att fråga.
