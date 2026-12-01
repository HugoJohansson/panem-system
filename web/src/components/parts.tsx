import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Assumption } from "../generated/schema";
import type { Level } from "../data";
import { LEVEL_SV, num } from "../format";
import { Slider } from "./ui";

type Label = "kanon" | "bimaterial" | "harlett" | "antagande";

const LABEL_TEXT: Record<Label, string> = {
  kanon: "kanon",
  bimaterial: "bimaterial",
  harlett: "härlett",
  antagande: "antagande",
};

/** Etiketterna kodas visuellt: kanon heldraget, bimaterial streckat, härlett kursivt, antagande skrafferat. */
export function LabelTag({ label }: { label: Label }) {
  const base = "inline-block px-1.5 py-px font-narrow text-[0.68rem] font-bold uppercase leading-4 tracking-[0.06em]";
  switch (label) {
    case "kanon":
      return <span className={`${base} bg-ink text-paper`}>{LABEL_TEXT[label]}</span>;
    case "bimaterial":
      return <span className={`${base} border border-dashed border-ink text-ink`}>{LABEL_TEXT[label]}</span>;
    case "harlett":
      return <span className={`${base} border border-rule italic text-ink normal-case`}>{LABEL_TEXT[label]}</span>;
    case "antagande":
      return (
        <span className={`${base} relative border border-coal text-ink`}>
          <span className="hatch absolute inset-0 opacity-40" aria-hidden />
          <span className="relative">{LABEL_TEXT[label]}</span>
        </span>
      );
  }
}

export function StatusTag({ status }: { status: "preliminar" | "verifierad" }) {
  return status === "verifierad" ? (
    <span className="font-narrow text-[0.68rem] font-bold uppercase tracking-[0.06em] text-coal">verifierad</span>
  ) : (
    <span className="font-narrow text-[0.68rem] font-bold uppercase tracking-[0.06em] text-ember">preliminär</span>
  );
}

/** Rutnät: 3 kolumner marginal och 9 kolumner innehåll. På mobil hamnar marginalen under innehållet. */
export function Section({
  title,
  eyebrow,
  margin,
  children,
}: {
  title?: string;
  eyebrow?: string;
  margin?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid grid-cols-12 gap-x-8 gap-y-4 border-t border-rule py-8">
      <aside className="order-2 col-span-12 text-[0.88rem] leading-snug text-coal md:order-1 md:col-span-3">
        {margin}
      </aside>
      <div className="order-1 col-span-12 min-w-0 md:order-2 md:col-span-9">
        {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
        {title && <h2 className="mb-4 font-narrow text-2xl font-bold leading-tight tracking-tight">{title}</h2>}
        {children}
      </div>
    </section>
  );
}

export function MarginNote({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="mb-4 border-l-2 border-rule pl-3">
      {title && <div className="eyebrow mb-1">{title}</div>}
      <div>{children}</div>
    </div>
  );
}

/** Reglage med diskreta lägen. Varje läge motsvarar ett förberäknat scenario. */
export function LevelSlider({
  assumption,
  level,
  onChange,
}: {
  assumption: Assumption;
  level: Level;
  onChange: (l: Level) => void;
}) {
  const levels = assumption.slider!.levels as Level[];
  const idx = levels.indexOf(level);
  const value = (l: Level) => (l === "low" ? assumption.low : l === "base" ? assumption.base : assumption.high);
  return (
    <div className="min-w-0">
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <span className="font-sans text-sm font-semibold">{assumption.slider!.ui_label}</span>
        <LabelTag label="antagande" />
      </div>
      <Slider
        min={0}
        max={levels.length - 1}
        step={1}
        value={[idx]}
        onValueChange={([i]) => onChange(levels[i])}
        aria-label={assumption.slider!.ui_label}
        aria-valuetext={`${LEVEL_SV[level]}: ${num(value(level), 3)} ${assumption.unit}`}
      />
      <div className="mt-1 flex justify-between text-xs">
        {levels.map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => onChange(l)}
            className={`num cursor-pointer text-left ${l === level ? "font-medium text-ink" : "text-coal"}`}
          >
            <span className="font-narrow uppercase tracking-wide">{LEVEL_SV[l]}</span> {num(value(l), 3)}
          </button>
        ))}
      </div>
      <div className="mt-0.5 text-xs text-coal">{assumption.unit}</div>
    </div>
  );
}

export function Banner({ count, onShowSources }: { count: number; onShowSources: () => void }) {
  if (count === 0) return null;
  return (
    <div role="note" className="border-b border-ember bg-paper-2">
      <div className="mx-auto max-w-6xl px-4 py-2.5 text-sm md:px-8">
        <span className="eyebrow mr-2 text-ember!">Preliminära källor</span>
        <span className="num">{count}</span> kanonvärden är ännu inte kontrollerade mot böckerna. Siffrorna kan
        ändras.{" "}
        <button type="button" onClick={onShowSources} className="cursor-pointer underline decoration-rule underline-offset-2 hover:decoration-ember">
          Se källorna
        </button>
      </div>
    </div>
  );
}

/** Kopierar den aktuella adressen, som innehåller reglagelägena. Ingen dialogruta, bara text bredvid knappen. */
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
    <div className="mt-5 text-sm">
      <button
        type="button"
        onClick={copy}
        className="cursor-pointer underline decoration-rule underline-offset-2 hover:decoration-ember"
      >
        Kopiera länk till scenariot
      </button>
      <span role="status" className={`ml-3 ${state === "fail" ? "text-ember" : "text-coal"}`}>
        {state === "ok" ? "Kopierad" : state === "fail" ? "Kunde inte kopiera" : ""}
      </span>
    </div>
  );
}
