# Fas 1: beslut och plan

Fas 0 granskades 2026-11-30. De öppna frågorna avgjordes så här (användaren bad Claude
välja det som blir bäst). Allt nedan gäller tills användaren säger något annat.

## Beslut

### B1. Flödesmodellen börjar med spannmål
- Vara: spannmål, enhet kg/år. Massbalansen ställs upp per vara (`flows.struct.single_commodity_balance`).
- Skäl: spannmål kopplar ihop båda modellerna. Tesserae i D12 gånger `flows.tessera_grain_kg` blir ett
  flöde in i D12, så skördens N och flödet in i D12 bygger på samma antaganden.
- Noder: D11 (jordbruk, kanon) och D9 (spannmål, bimaterial) som producenter; Kapitolium; lokal
  förbrukning per distrikt; D12 som mottagare via tesserae; svinn.
- Övriga varor (kol D12, fisk D4, timmer D7, textil D8) kommer senare, en balans per vara.

### B2. Monte Carlo slumpar hushåll, och den analytiska lösningen räknar med E[N]
- Analytiskt: `N_t` = det förväntade antalet lotter i skålen. Ger `p_t = n_t / E[N_t]`.
- Monte Carlo: för varje simulerat distrikt avgör en Bernoulli(`tesserae_uptake_share`) om ett
  valbart barn tar tesserae, och antalet per år dras som `1 + Poisson(tesserae_per_taker − 1)`.
  Därefter dras en lott ur skålen. Det ger:
  1. en kontroll av den analytiska lösningen (skillnaden ska vara liten eftersom N är stort, och
     den lilla avvikelsen som Jensens olikhet ger visas i stället för att döljas),
  2. spridningen i N och P, som den analytiska lösningen inte ger.
- Fast seed. Seed skrivs i `RunMeta`.
- Nytt strukturellt antagande att lägga till: syskon i samma hushåll tar tesserae oberoende av
  varandra (kanon säger inget om det).

### B3. Personprofiler i en egen fil: `data/profiles.yaml`
- Profilerna är frågor till modellen ("vem räknar vi på?"), inte antaganden. De får därför ingen
  low/base/high och ingår inte i tornadon.
- Ny modell `Profile` i `engine/models.py`: id, kön, tesserae_per_year, first_tessera_age och
  etikett.
- Startuppsättning:
  - `utan_tesserae`: 0 tesserae (Madge-lik)
  - `katniss_lik`: 3 tesserae per år från 12 år, flicka (härlett)
  - `gale_lik`: 5 tesserae per år från 12 år, pojke (härlett)

### B4. Designriktningen gäller, se [design.md](design.md)

## Beslut som togs under fas 1 (2026-12-01)

- **B5. Spannmålsbalansen** (`engine/flows.py`): produktion i D9 och D11 skalas per distriktsinvånare.
  Därefter går svinn bort, Kapitolium tar sin andel och resten fördelas tillbaka till distrikten efter
  befolkning. Tesserae till D12 tas ur D12:s del. Om tesserae är större än D12:s del flaggas det
  (`d12.tesserae_exceed_allocation`), och balansen går ändå ihop.
  Tre nya antaganden: `flows.grain_output_per_capita` (reglage), `flows.grain_need_kg_per_person` och
  `flows.d12_population_share`. `flows.tessera_oil_l` ströks, eftersom ingen oljebalans finns än.
  Scenarier: flöden 27 (3 reglage), skörd 18, totalt 45. Flödesscenarierna räknar med skördens
  antaganden på base.
- **B6. Skördens regler läses ur canon.yaml** (`engine/rules.py`). När ett kanonvärde verifieras eller
  ändras följer motorn med. Regler som motorn inte stöder (t.ex. `entries_carry_over: false`) ger ett
  fel, inte ett tyst felaktigt resultat.
- **B7. Analytiskt räknas personen in i skålen** i stället för ett genomsnittligt barn i samma
  årskull: N_t = n_t + E[övriga].
- **B8. Tornadon räknar analytiskt** (inte med Monte Carlo, vars brus skulle synas som falsk
  känslighet). Utfall: P för Katniss-lik, tesseraetäckning i D12 och spannmål till Kapitolium.
  Antaganden utan effekt listas i `no_effect`, eftersom det också är ett resultat.
- **B9. results/*.json checkas inte in.** De genereras av `build.py` i CI vid deploy.
- **B11. Sidan publiceras på GitHub Pages direkt, även med preliminär kanon** (användarens beslut
  2026-12-01: "vi publiceras oavsett, ändrar med tiden"). CI kör det vanliga `build.py`, inte
  `--release`. Så länge `sources.json.release_blockers` inte är tom visar webben en tydlig banderoll om
  att källorna är preliminära, med antalet. Banderollen försvinner automatiskt när listan är tom.
  `--release` behålls för att märka en helt verifierad version (git-tagg).
- **B10. Webben läser `results/sources.json`** för reglage, källnoter och etiketter, så att den inte
  behöver läsa YAML.

## Plan för fas 1 (motorn, inget webbgränssnitt): KLAR 2026-12-01, väntar på granskning

1. `engine/hashing.py`: sha256 över `data/*.yaml` i sorterad ordning, plus git-commit och dirty-flagga.
2. `engine/reaping.py`: lotter per ålder, E[N_t] per könsskål, p_t och P (kumulativt). Testfallen
   Katniss, Gale och Madge ska köras genom motorn. Testet med formeln i `test_data_files.py` ersätts.
3. `engine/montecarlo.py` (numpy): enligt B2.
4. `engine/flows.py`: spannmålsbalans enligt B1. Testet kräver att `balance_residual` ≈ 0 i varje nod.
5. `engine/tornado.py`: ett antagande i taget (low och high, övriga på base). Utfall:
   P_kumulativ för `katniss_lik`, plus en flödesstorhet (Kapitoliums spannmål).
6. `build.py`: skriver alla scenarier till `results/*.json`. `--release` vägrar om
   `release_blockers()` inte är tom eller om git är dirty. Utan flaggan varnar den bara.
7. Lägg numpy i `pyproject.toml`.

Granskning, sedan fas 2 (webben).

## Parallellt: verifiering av kanon (kräver böckerna)

Verifieringen kan inte automatiseras. Fandom blockerar automatiska anrop, och boktext får inte
ligga i repot. Den görs för hand: ange bok, kapitel, sida och utgåva och sätt `status: verifierad`.
Prioritet:
1. `d12.population_alt` (10 000, bok 3?). Ta bort posten om siffran inte står där.
2. Reglerna för skörden och tesserae samt de tre testfallen (troligen bok 1, kap. 1).
3. Industrierna i D1, D2, D3, D5 och D10, som kan vara kanon. Ändra i så fall etiketten.
4. Vad Capitol.PN:s 862 568 tesserae faktiskt mäter (webbarkivet).
