# Fas 3: osäkerhetsintervall

Byggd 2026-12-01 på användarens önskan: "10 % men inom parentes (5–15 %)".

## Beslut

- **B20. Ett tal plus ett intervall.** Talet före parentesen är basscenariot, samma tal som reglagen
  och tabellerna visar. Parentesen är 5:e–95:e percentilen när antagandena slumpas. Medianen (p50)
  sparas också men visas inte som huvudtal, för att inte få två konkurrerande "bästa" tal.
- **B21. Triangelfördelning (low, base, high) med toppen vid base**, oberoende per antagande.
  Det är standardvalet när det bara finns tre punkter. Intervallets bredd beror på valet: en
  likformig fördelning skulle ge bredare intervall och PERT smalare. Antagandena antas vara
  oberoende. Om två antaganden egentligen hänger ihop, till exempel familjestorlek och andelen
  som tar tesserae, underskattas eller överskattas spridningen.
- **B22. Två slags intervall.**
  - *Per scenario* (Skörden, Flöden): reglagens antaganden står på det valda läget, och övriga
    slumpas. Betydelse: "osäkerheten givet dina reglageval".
  - *Samlat* (Känslighet, `interval_all`): allt slumpas. Betydelse: "hur mycket vi vet totalt".
- **B23. En formel för både tal och vektorer.** `engine/reaping.py:analytic_arrays` och
  `engine/flows.py:grain_balance` räknar på numpy-vektorer, och basberäkningen använder samma
  kod med enstaka tal. Testerna kontrollerar att de två sätten ger samma svar.
- **B24. Samma slumpström per modul för alla scenarier** (common random numbers). Intervallen
  skiljer sig mellan scenarier bara genom reglagens värden, inte genom slumpbrus. 10 000
  dragningar per modul, med seed i `RunMeta`.
- **B25. Intervallen täcker bara de numeriska antagandena.** De strukturella antagandena
  (oberoende år, inga frivilliga osv.) ingår inte. Monte Carlo-kontrollen av hushållen är något
  annat: den visar slumpen *inom* ett distrikt och inte vår okunskap om antagandena.

## Första resultat (basscenariot, seed 20261130)

| utfall | bas | givet reglagen | allt varierar |
|---|---|---|---|
| Katniss-lik, P(dras 12–18 år) | 2,80 % | 2,21–3,35 % | 1,69–3,36 % |
| Utan tesserae | 0,71 % | 0,56–0,85 % | |
| Gale-lik | 4,17 % | 3,30–4,96 % | |
| Tesserae täcker av D12:s spannmålsbehov | 7,4 % | 4,6–13,8 % | 4,4–16,0 % |
| Spannmål till Kapitolium | 60 800 t/år | | 33 000–135 000 t/år |

**Varför ligger basvärdet nära övre kanten för Katniss-lik?** Befolkningen i D12 har low = base =
8 000 och high = 10 000, så den kan bara gå uppåt. En större befolkning ger en större skål och en
lägre risk. Även tesseraeantagandena är sneda. Basfallet är alltså ett av de farligare hörnen.
Om bok 3 inte bekräftar 10 000 försvinner den skevheten (se `docs/lasguide.md`).

## Robusthet: hur mycket beror intervallen på fördelningsvalet?

`scripts/distribution_robustness.py` (20 000 dragningar, allt slumpat, 2026-12-01):

| utfall | bas | triangel (vald) | likformig | PERT |
|---|---|---|---|---|
| Katniss-lik, P(dras 12–18 år) | 2,80 % | 1,70–3,34 % | 1,39–3,60 % | 1,91–3,52 % |
| Tesserae täcker av D12:s behov | 7,4 % | 4,4–15,9 % | 3,5–21,5 % | 4,2–13,9 % |
| Spannmål till Kapitolium | 60 800 t/år | 33 600–132 800 | 27 000–206 000 | 34 700–127 500 |

Slutsats: basvärdet ligger inom intervallet med alla tre fördelningarna, och storleksordningen
står sig. Gränserna flyttar sig däremot märkbart, mest den övre gränsen för de flödesutfall som
har sneda intervall. Den likformiga fördelningen är det mest försiktiga valet (bredast). Triangeln
behålls, eftersom base är tänkt som det mest troliga värdet. Sidan ska säga att gränserna beror på
det valet.

## Konsekvens för läsningen

När ett intervall i `data/assumptions.yaml` snävas in efter läsningen krymper parenteserna
automatiskt vid nästa push. Inget i koden behöver ändras.
