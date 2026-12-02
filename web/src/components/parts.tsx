import { useEffect, useRef, useState } from "react";

type Label = "kanon" | "bimaterial" | "harlett" | "antagande";

const LABEL_TEXT: Record<Label, string> = {
  kanon: "kanon",
  bimaterial: "bimaterial",
  harlett: "härlett",
  antagande: "antagande",
};

/** Etiketten som kursivt ord i löpande text. */
export function LabelTag({ label }: { label: Label }) {
  return (
    <span className={`tag tag-${label}`}>{LABEL_TEXT[label]}</span>
  );
}

export function StatusTag({ status }: { status: "preliminar" | "verifierad" }) {
  // Bara kontrollerade värden märks. Okontrollerade visas utan status tills de är avstämda mot böckerna.
  return status === "verifierad" ? <span className="status-ver">verifierad</span> : null;
}

/** Kopierar den aktuella adressen, som innehåller reglagelägena. Bara text bredvid knappen, ingen dialogruta. */
export function CopyLinkButton() {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const flash = (s: "ok" | "fail") => {
    setState(s);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  };
  const copy = () => {
    if (!navigator.clipboard) return flash("fail");
    navigator.clipboard.writeText(window.location.href).then(
      () => flash("ok"),
      () => flash("fail"),
    );
  };
  return (
    <p className="!mt-4">
      <button type="button" onClick={copy} className="link-btn">
        Kopiera länk till scenariot
      </button>
      <span role="status" className="ml-3 italic" style={{ color: "var(--ink-2)" }}>
        {state === "ok" ? "Kopierad" : state === "fail" ? "Kunde inte kopiera" : ""}
      </span>
    </p>
  );
}
