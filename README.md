# Panem som system

Världen i The Hunger Games modellerad som ett system:

1. **Skörden**: hur troligt det är att en person dras, givet ålder och tesserae. Räknas analytiskt och kontrolleras med Monte Carlo.
2. **Spannmålsflöden** från distrikten till Kapitolium, uppställda som massbalans.
3. **Känslighet och osäkerhet**: vilka antaganden som avgör svaren, och intervall för resultaten.

**Sidan:** https://hugojohansson.github.io/panem-system/

All beräkning sker i Python (`engine/`). Webben (`web/`) läser bara förberäknade resultat. Varje
värde är märkt som *kanon*, *bimaterial*, *härlett* eller *antagande*. Indata finns i `data/`.
Repot innehåller inga citat ur böckerna.

```sh
python3 -m venv .venv && .venv/bin/pip install -e '.[dev]'
.venv/bin/pytest
.venv/bin/python build.py          # skriver results/*.json
cd web && npm install && npm run dev
```

Ett fanprojekt utan koppling till upphovspersonerna.
