# Läsguide: verifiera kanon medan du läser

Du läser böckerna och fyller i källorna. Resten sköter motorn. Varje gång du pushar en
ändring i `data/canon.yaml` räknas allt om och sidan uppdateras.

## Så verifierar du ett värde

1. Hitta stället i boken. **Skriv inte av texten.** Repot får inte innehålla boktext.
2. Öppna `data/canon.yaml` och leta upp id:t (tabellen nedan).
3. Fyll i `book_ref` helt och ändra `status`:

```yaml
  - id: reaping.min_age
    label: kanon
    status: verifierad          # var: preliminar
    value: 12
    ...
    book_ref: {book: 1, chapter: 1, page: 13, edition: "Scholastic 2008, inbunden, ISBN 978-0-439-02348-1"}
```

- `edition` behövs eftersom sidnumren skiljer sig mellan utgåvor. Läser du en svensk översättning
  anger du den (förlag, år och ISBN). Det är också en utgåva.
- Om boken säger något **annat** än det preliminära värdet: ändra `value` och skriv en `note`.
  Motorn följer med automatiskt. Om ändringen bryter en regel som motorn förutsätter stoppar
  bygget med ett tydligt fel.
- Om något **inte står** i boken: ändra `label: kanon` till `bimaterial` (och ta bort `book_ref`)
  eller ta bort posten.
- Kör `.venv/bin/pytest` innan du pushar. Testerna fångar en ofullständig `book_ref` och liknande.

När alla kanonvärden är verifierade försvinner banderollen på sidan av sig själv. Sammanfattningen
av varje CI-körning på GitHub (fliken Actions, steget "Releasestatus") visar hela tiden hur många
som återstår. När det står "Release: klar" märker du versionen med kommandot som står där.

## Allt annat du hittar: fyndloggen

Allt som inte är ett kanonvärde men som säger något om modellen, till exempel årskullarnas storlek,
familjestorlekar eller regler som fungerar annorlunda, skriver du i **`docs/fynd.md`**. Där finns en
rubrik per antagande. Bara egna ord och sidhänvisningar.

## Efter läsningen

Säg till Claude: *"jag har läst klart, revidera utifrån docs/fynd.md"*. Då snävas intervallen in i
`data/assumptions.yaml`, och modellen ändras om något i böckerna säger emot den. Allt annat sker
automatiskt vid push: omräkning, tester, sidan och intervallen.

## Vad du ska leta efter

Ordningen följer var värdena troligen står. Bok och kapitel i `book_ref` är bara ledtrådar.

### Bok 1 (Hungerspelen), början: troligen kapitel 1–2

| id | kontrollera |
|---|---|
| `reaping.min_age`, `reaping.max_age` | valbar från 12 till och med 18 år |
| `reaping.base_entries_first_year` | en lott vid 12 år |
| `reaping.base_entries_added_per_year` | en lott till varje år, och de tidigare ligger kvar (7 vid 18) |
| `tessera.ration` | vad en tessera ger (spannmål och olja, ett år, en person) |
| `tessera.entries_per_tessera` | en extra lott per tessera |
| `tessera.entries_carry_over` | att tesseraelotterna också ligger kvar |
| `tessera.per_family_member` | att man kan ta tesserae för varje familjemedlem |
| `test.katniss` | 20 lotter vid 16 år |
| `test.gale` | 42 lotter vid 18 år |
| `test.madge` | 5 lotter (inga tesserae) vid 16 år |
| `d12.population` | omkring 8 000 invånare |
| `district.12` | kolbrytning |
| `panem.participating_districts` | 12 distrikt deltar, distrikt 13 räknas som förstört |
| `reaping.tributes_per_sex_per_district` | en flicka och en pojke per distrikt |
| `reaping.separate_bowls_by_sex` | var sin skål. Troligen vid själva skörden (kap. 2) |

### Hela serien: distriktens industrier

| id | kontrollera | status nu |
|---|---|---|
| `district.4` fiske, `district.7` timmer, `district.8` textil, `district.11` jordbruk | att det sägs i romanerna | kanon (preliminär) |
| `district.1` lyxvaror, `district.2` sten/fredsväktare, `district.3` elektronik, `district.5` kraft, `district.10` boskap | **kan** stå i bok 2 eller 3. I så fall: byt till `kanon` och fyll i `book_ref` | bimaterial |
| `district.6` transport, `district.9` spannmål | troligen bara film/wiki | bimaterial |

### Bok 3 (Revolt)

| id | kontrollera |
|---|---|
| `d12.population_alt` | står det en siffra på omkring 10 000? Om inte: ta bort posten och ändra `high` i `reaping.population_d12` |

### Utanför böckerna (webbarkiv)

| id | kontrollera |
|---|---|
| `d12.population_capitolpn`, `d12.tesserae_capitolpn` | Capitol.PN via webbarkivet: vad mäter 862 568 egentligen? |

## Var lönar det sig att leta extra?

Tornadon visar vilka antaganden som påverkar svaren mest. För skörden är det **åldersstrukturen**
(hur många barn det finns per årskull) och **hur vanligt det är att ta tesserae**, inte befolkningen.
Allt som säger något om dem är guld värt:

- hur många barn som står på torget vid skörden, eller hur stora årskullarna är
- hur vanligt det är att ta tesserae (i Sömmen jämfört med stan)
- hur stora familjerna brukar vara

Sådant blir inte ett kanonvärde direkt, men det kan snäva in `low` och `high` i
`data/assumptions.yaml`. Anteckna bok, kapitel och sida, så lägger vi in det.
