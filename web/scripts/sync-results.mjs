// Kopierar ../results/*.json till public/data/. Webben läser bara dessa filer.
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "..", "..", "results");
const dst = join(here, "..", "public", "data");
const files = existsSync(src) ? readdirSync(src).filter((f) => f.endsWith(".json")) : [];
const needed = ["sources.json", "reaping.json", "flows.json", "tornado.json"];
const missing = needed.filter((f) => !files.includes(f));
if (missing.length) {
  console.error(`saknar results/${missing.join(", results/")}: kör först  python build.py  i repots rot`);
  process.exit(1);
}
mkdirSync(dst, { recursive: true });
for (const f of files) copyFileSync(join(src, f), join(dst, f));
console.log(`kopierade ${files.length} resultatfiler till public/data/`);
