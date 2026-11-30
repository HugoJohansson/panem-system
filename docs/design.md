# Designriktning för webben (fas 2)

Idé: **Kapitoliums eget register över distrikten.** Sidan ska se ut som en myndighetsbok, inte
som en produktsida. Den är saklig och tät, med källnoter i marginalen.

## Typsnitt
- **Source Serif 4**: brödtext och förklaringar.
- **Archivo / Archivo Narrow**: rubriker, etiketter och reglage. En grotesk med industriell bakgrund.
- **IBM Plex Mono**: alla tal och tabeller, med siffror i fast bredd (`font-variant-numeric: tabular-nums`).
- Inte Inter och inga systemtypsnitt som huvudtypsnitt.

## Färg (tokens på `:root`)
| token | värde | används till |
|---|---|---|
| `--paper` | `#F2EEE6` | bakgrund (registerpapper) |
| `--ink` | `#1C1B19` | text, linjer |
| `--coal` | `#4A4844` | sekundär text, distrikt i viloläge |
| `--rule` | `#CFC8BB` | tunna linjer, rutnät |
| `--ember` | `#B5401F` | **enda accenten**: "dragen" och flödet till Kapitolium |

- Inga gradienter och ingen lila.
- Distrikten är gråa och markeras med accentfärgen först när man håller muspekaren över dem eller väljer dem.
- Mörkt läge: kol `#161513` som bakgrund och papper som text. Accenten behålls men ljusas upp till `#D4613C`.

## Rutnät
- 12 kolumner, asymmetriskt: **3 kolumner marginal** (källnoter, etiketter, antaganden) och **9 kolumner innehåll**.
- Vänsterställt. Inget centrerat utom siffror i tabeller, som högerställs.
- På mobil hamnar marginalnoterna under respektive stycke, med 16 px kantmarginal.

## Etiketterna syns i diagrammen
| etikett | visuell kodning |
|---|---|
| kanon | heldragen fyllning eller linje |
| bimaterial | streckad kontur |
| härlett | kursiv etikett, normal fyllning |
| antagande | skrafferad fyllning (diagonal) |

En skrafferad tornadostapel visar alltså direkt att resultatet hänger på våra egna antaganden.

## Komponenter
- shadcn/ui bara för reglage (Slider) och flikar (Tabs), med egen stil enligt tokens ovan.
- d3-sankey beräknar bara layouten. Allt ritas som egen SVG i React.
- Reglagen har diskreta lägen och väljer ett förberäknat scenario. Inget interpoleras.
