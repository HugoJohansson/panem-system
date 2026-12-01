import { useEffect, useRef, useState } from "react";

type Label = "kanon" | "bimaterial" | "harlett" | "antagande";

const LABEL_TEXT: Record<Label, string> = {
  kanon: "kanon",
  bimaterial: "bimaterial",
  harlett: "härlett",
  antagande: "antagande",
};

/** Etiketterna kodas visuellt: kanon heldraget, bimaterial streckat, härlett kursivt, antagande skrafferat. */
export function LabelTag({ label }: { label: Label }) {
  return (
    <span className={`tag tag-${label}`}>
      {label === "antagande" && <span className="hatch absolute inset-0 opacity-30" aria-hidden />}
      <span className="relative">{LABEL_TEXT[label]}</span>
    </span>
  );
}

export function StatusTag({ status }: { status: "preliminar" | "verifierad" }) {
  return <span className={status === "verifierad" ? "status-ver" : "status-pre"}>{status === "verifierad" ? "verifierad" : "preliminär"}</span>;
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
    <p className="!mt-4 text-[0.92rem]">
      <button type="button" onClick={copy} className="pen-btn">
        Kopiera länk till scenariot
      </button>
      <span role="status" className="ml-3 italic" style={{ color: state === "fail" ? "var(--red)" : "var(--ink-2)" }}>
        {state === "ok" ? "Kopierad" : state === "fail" ? "Kunde inte kopiera" : ""}
      </span>
    </p>
  );
}
