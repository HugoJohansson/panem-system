import type { ReactNode } from "react";
import type { BookRef, WebSource } from "../generated/schema";
import { LabelTag, MarginNote, Section, StatusTag } from "../components/parts";
import type { Results } from "../data";
import { num } from "../format";

const REPO = "https://github.com/HugoJohansson/panem-system";

function Th({ children, right }: { children: ReactNode; right?: boolean }) {
  return (
    <th className={`py-1.5 pr-4 align-bottom font-narrow text-[0.72rem] font-bold uppercase tracking-wide text-coal ${right ? "text-right" : "text-left"}`}>
      {children}
    </th>
  );
}

function bookRef(b: BookRef): string {
  if (b.book === null) return "–";
  const parts = [`bok ${b.book}`];
  if (b.chapter !== null) parts.push(`kap. ${b.chapter}`);
  if (b.page !== null) parts.push(`s. ${b.page}`);
  if (b.edition) parts.push(b.edition);
  return parts.join(", ");
}

function Web({ s }: { s: WebSource }) {
  return (
    <a href={s.url} target="_blank" rel="noreferrer" title={s.accessed ? `kontrollerad ${s.accessed}` : "länken är inte kontrollerad"}>
      {s.title}
      {!s.accessed && <span className="text-ember"> *</span>}
    </a>
  );
}

function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  );
}

export function SourcesView({ results }: { results: Results }) {
  const { sources } = results;
  const { canon, assumptions, profiles, meta, release_blockers } = sources;

  return (
    <>
      <Section
        eyebrow="Register"
        title="Källor och antaganden"
        margin={
          <>
            <MarginNote title="Status">
              <span className="num">{release_blockers.length}</span> kanonvärden är preliminära. Ett värde blir
              verifierat först när bok, kapitel, sida och utgåva har angetts.
            </MarginNote>
            <MarginNote>
              <span className="text-ember">*</span> Webblänken är inte kontrollerad.
            </MarginNote>
            <MarginNote title="Upphovsrätt">Inga citat ur böckerna. Reglerna är skrivna med egna ord.</MarginNote>
          </>
        }
      >
        <Table>
          <thead>
            <tr className="border-b border-ink">
              <Th>Regel</Th>
              <Th right>Värde</Th>
              <Th>Etikett</Th>
              <Th>Bok</Th>
              <Th>Webb</Th>
            </tr>
          </thead>
          <tbody>
            {canon.values.map((v) => (
              <tr key={v.id} className="border-b border-rule align-top">
                <td className="py-2 pr-4">
                  {v.rule}
                  {v.note && <div className="mt-1 text-xs text-coal">{v.note}</div>}
                  <div className="num mt-0.5 text-[0.7rem] text-coal">{v.id}</div>
                </td>
                <td className="num py-2 pr-4 text-right whitespace-nowrap">
                  {typeof v.value === "number" ? num(v.value, 3) : String(v.value)}
                  {v.unit && <span className="text-coal"> {v.unit}</span>}
                </td>
                <td className="py-2 pr-4 whitespace-nowrap">
                  <LabelTag label={v.label} /> <StatusTag status={v.status} />
                </td>
                <td className="py-2 pr-4 text-xs">{bookRef(v.book_ref)}</td>
                <td className="py-2 pr-4 text-xs">
                  <Web s={v.web_source} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Section>

      <Section title="Distriktens industrier">
        <Table>
          <thead>
            <tr className="border-b border-ink">
              <Th right>Nr</Th>
              <Th>Industri</Th>
              <Th>Etikett</Th>
              <Th>Not</Th>
            </tr>
          </thead>
          <tbody>
            {[...canon.districts].sort((a, b) => a.number - b.number).map((d) => (
              <tr key={d.id} className="border-b border-rule align-top">
                <td className="num py-1.5 pr-4 text-right">{d.number}</td>
                <td className="py-1.5 pr-4">{d.industry}</td>
                <td className="py-1.5 pr-4 whitespace-nowrap">
                  <LabelTag label={d.label} /> <StatusTag status={d.status} />
                </td>
                <td className="py-1.5 pr-4 text-xs text-coal">{d.note}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Section>

      <Section title="Testfall" margin={<MarginNote>Motorn måste ge exakt dessa lotter. Det kontrolleras i testerna.</MarginNote>}>
        <Table>
          <thead>
            <tr className="border-b border-ink">
              <Th>Person</Th>
              <Th right>Ålder</Th>
              <Th right>Lotter</Th>
              <Th>Härledd historik</Th>
            </tr>
          </thead>
          <tbody>
            {canon.test_cases.map((t) => (
              <tr key={t.id} className="border-b border-rule align-top">
                <td className="py-1.5 pr-4">
                  {t.person} <StatusTag status={t.status} />
                </td>
                <td className="num py-1.5 pr-4 text-right">{t.age}</td>
                <td className="num py-1.5 pr-4 text-right">{t.expected_entries}</td>
                <td className="py-1.5 pr-4 text-xs">
                  <LabelTag label="harlett" /> {t.derived_history.reasoning}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Section>

      <Section title="Antaganden" margin={<MarginNote>Varje antagande har ett lågt värde, ett basvärde och ett högt värde. Alla ingår i tornadon.</MarginNote>}>
        <Table>
          <thead>
            <tr className="border-b border-ink">
              <Th>Antagande</Th>
              <Th right>Låg</Th>
              <Th right>Bas</Th>
              <Th right>Hög</Th>
              <Th>Reglage</Th>
            </tr>
          </thead>
          <tbody>
            {assumptions.assumptions.map((a) => (
              <tr key={a.id} className="border-b border-rule align-top">
                <td className="py-2 pr-4">
                  {a.description}
                  <div className="mt-1 text-xs text-coal">{a.rationale}</div>
                  <div className="num mt-0.5 text-[0.7rem] text-coal">
                    {a.id} · {a.unit}
                  </div>
                </td>
                <td className="num py-2 pr-4 text-right">{num(a.low, 3)}</td>
                <td className="num py-2 pr-4 text-right">{num(a.base, 3)}</td>
                <td className="num py-2 pr-4 text-right">{num(a.high, 3)}</td>
                <td className="py-2 pr-4 text-xs">{a.slider ? a.slider.ui_label : "–"}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Section>

      <Section title="Strukturella antaganden" margin={<MarginNote>Antaganden om modellens form. De saknar siffror och ingår därför inte i tornadon.</MarginNote>}>
        <ul className="space-y-3">
          {assumptions.structural.map((s) => (
            <li key={s.id} className="border-b border-rule pb-3">
              <div>{s.description}</div>
              <div className="mt-1 text-sm text-coal">
                <span className="eyebrow mr-1">Om det inte håller</span> {s.consequence}
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Profiler">
        <ul className="space-y-2">
          {profiles.profiles.map((p) => (
            <li key={p.id}>
              <LabelTag label={p.label} /> <span className="font-sans font-semibold">{p.id}</span>: {p.description}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Härkomst för det här bygget">
        <dl className="num grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
          <dt className="text-coal">seed</dt>
          <dd>{meta.seed}</dd>
          <dt className="text-coal">datahash</dt>
          <dd className="break-all">{meta.data_hash}</dd>
          <dt className="text-coal">git-commit</dt>
          <dd className="break-all">
            <a href={`${REPO}/commit/${meta.git_commit}`}>{meta.git_commit.slice(0, 10)}</a>
            {meta.git_dirty && <span className="text-ember"> (oincheckade ändringar)</span>}
          </dd>
          <dt className="text-coal">motor</dt>
          <dd>{meta.engine_version}</dd>
        </dl>
      </Section>
    </>
  );
}
