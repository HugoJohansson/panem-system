import type { ReactNode } from "react";
import type { BookRef, SourcesFile, WebSource } from "../generated/schema";
import { Figure } from "../components/Figure";
import { LabelTag, StatusTag } from "../components/parts";
import { Section } from "../components/Section";
import { Sidenote } from "../components/Sidenote";
import { assumptionById, type Results } from "../data";
import { num } from "../format";

const REPO = "https://github.com/HugoJohansson/panem-system";

interface SourceEntry {
  id: string;
  n: number;
  rule: string;
  label: "kanon" | "bimaterial";
  status: "preliminar" | "verifierad";
  book_ref: BookRef;
  web_source: WebSource;
  note: string | null;
  value?: string;
}

/** Källförteckningen, numrerad i ordningen värden, distrikt, testfall. */
export function buildSourceList(sources: SourcesFile): SourceEntry[] {
  const { values, districts, test_cases } = sources.canon;
  const all = [
    ...values.map((v) => ({
      ...v,
      value: `${typeof v.value === "number" ? num(v.value, 3) : v.value === true ? "ja" : v.value === false ? "nej" : String(v.value)}${v.unit ? ` ${v.unit}` : ""}`,
    })),
    ...districts.map((d) => ({ ...d, value: undefined as string | undefined })),
    ...test_cases.map((t) => ({ ...t, value: `${t.expected_entries} lotter vid ${t.age} år` as string | undefined })),
  ];
  return all.map((e, i) => ({
    id: e.id,
    n: i + 1,
    rule: e.rule,
    label: e.label,
    status: e.status,
    book_ref: e.book_ref,
    web_source: e.web_source,
    note: e.note,
    value: e.value,
  }));
}

function bookRef(b: BookRef): string | null {
  if (b.book === null) return null;
  const parts = [`bok ${b.book}`];
  if (b.chapter !== null) parts.push(`kap. ${b.chapter}`);
  if (b.page !== null) parts.push(`s. ${b.page}`);
  if (b.edition) parts.push(b.edition);
  return parts.join(", ");
}

function Table({ children }: { children: ReactNode }) {
  return <table className="tbl">{children}</table>;
}

export function SourcesView({ results }: { results: Results }) {
  const { sources } = results;
  const { canon, assumptions, profiles, meta, release_blockers } = sources;
  const byId = assumptionById(sources);
  const list = buildSourceList(sources);
  const methods = [
    { name: "Skörden", u: results.reaping.uncertainty },
    { name: "Flöden", u: results.flows.uncertainty },
    { name: "Känslighet", u: results.tornado.uncertainty },
  ];
  const names = (ids: string[]) => ids.map((id) => (byId.get(id)?.description ?? id).replace(/\.$/, ""));

  return (
    <Section id="kallor" num={4} title="Metod och källor">
      <p className="lead">
        Varje värde har en etikett. <LabelTag label="kanon" /> står i romanerna, <LabelTag label="bimaterial" /> kommer från
        filmer, Capitol.PN eller wiki utan bokstöd, <LabelTag label="antagande" /> är vårt val med ett lågt, ett bas- och ett
        högt värde, och <LabelTag label="harlett" /> är uträknat ur de andra.
        <Sidenote>
          <span className="num">{release_blockers.length}</span> kanonvärden är preliminära. Ett värde blir verifierat först
          när bok, kapitel, sida och utgåva har angetts.
        </Sidenote>
      </p>
      <p>Inga citat ur böckerna ingår. Reglerna är skrivna med egna ord.</p>

      <h3 className="sc" id="kallforteckning">Källförteckning</h3>
      <ol className="refs">
        {list.map((e) => {
          const book = bookRef(e.book_ref);
          return (
            <li key={e.id} id={`kalla-${e.n}`}>
              <span className="ref-n">[{e.n}]</span>
              <span>
                {e.rule}
                {e.value && <span className="num"> ({e.value})</span>}{" "}
                <LabelTag label={e.label} /> <StatusTag status={e.status} />
                {book ? <span style={{ color: "var(--ink-2)" }}> · {book}</span> : null}
                {" · "}
                <a href={e.web_source.url} target="_blank" rel="noreferrer" title={e.web_source.accessed ? `kontrollerad ${e.web_source.accessed}` : "länken är inte kontrollerad"}>
                  {e.web_source.title}
                </a>
                {!e.web_source.accessed && <span style={{ color: "var(--red)" }}> *</span>}
                {e.note && <span style={{ display: "block", color: "var(--ink-2)", fontSize: "0.86rem" }}>{e.note}</span>}
                <span className="num" style={{ display: "block", color: "var(--ink-2)", fontSize: "0.72rem" }}>{e.id}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <p style={{ fontSize: "0.88rem", color: "var(--ink-2)" }}>
        <span style={{ color: "var(--red)" }}>*</span> Webblänken är inte kontrollerad.
      </p>

      <Figure
        kind="tabell"
        n={4}
        id="tabell-4"
        caption={
          <>
            Distriktens industrier. Samma värden som i källförteckningen.
            <Sidenote>Testfallen Katniss, Gale och Madge måste ge exakt de lotter som anges. Det kontrolleras i testerna.</Sidenote>
          </>
        }
        wide={false}
      >
        <Table>
          <thead>
            <tr>
              <th className="r">Nr</th>
              <th>Industri</th>
              <th>Etikett</th>
              <th>Not</th>
            </tr>
          </thead>
          <tbody>
            {[...canon.districts].sort((a, b) => a.number - b.number).map((d) => (
              <tr key={d.id}>
                <td className="num r">{d.number}</td>
                <td>{d.industry}</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <LabelTag label={d.label} /> <StatusTag status={d.status} />
                </td>
                <td style={{ color: "var(--ink-2)", fontSize: "0.85rem" }}>{d.note}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Figure>

      <Figure kind="tabell" n={5} id="tabell-5" caption="Testfall och deras härledda historik." wide={false}>
        <Table>
          <thead>
            <tr>
              <th>Person</th>
              <th className="r">Ålder</th>
              <th className="r">Lotter</th>
              <th>Härledd historik</th>
            </tr>
          </thead>
          <tbody>
            {canon.test_cases.map((t) => (
              <tr key={t.id}>
                <td>
                  {t.person} <StatusTag status={t.status} />
                </td>
                <td className="num r">{t.age}</td>
                <td className="num r">{t.expected_entries}</td>
                <td style={{ fontSize: "0.85rem" }}>
                  <LabelTag label="harlett" /> {t.derived_history.reasoning}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Figure>

      <h3 className="sc">Antaganden</h3>
      <p>Varje antagande har ett lågt värde, ett basvärde och ett högt värde. Alla ingår i tornadon.</p>
      <Figure kind="tabell" n={6} id="tabell-6" caption="Antaganden med låg, bas och hög, och vilket reglage de hör till." wide={false}>
        <Table>
          <thead>
            <tr>
              <th>Antagande</th>
              <th className="r">Låg</th>
              <th className="r">Bas</th>
              <th className="r">Hög</th>
              <th>Reglage</th>
            </tr>
          </thead>
          <tbody>
            {assumptions.assumptions.map((a) => (
              <tr key={a.id}>
                <td>
                  {a.description}
                  <div style={{ color: "var(--ink-2)", fontSize: "0.82rem" }}>{a.rationale}</div>
                  <div className="num" style={{ color: "var(--ink-2)", fontSize: "0.7rem" }}>
                    {a.id} · {a.unit}
                  </div>
                </td>
                <td className="num r">{num(a.low, 3)}</td>
                <td className="num r">{num(a.base, 3)}</td>
                <td className="num r">{num(a.high, 3)}</td>
                <td style={{ fontSize: "0.85rem" }}>{a.slider ? a.slider.ui_label : "–"}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Figure>

      <h3 className="sc">Osäkerhetsberäkning</h3>
      <p>
        Varje antagande slumpas oberoende ur en triangelfördelning mellan låg och hög, med toppen vid bas. Intervallet är
        den 5:e till 95:e percentilen av utfallen. Själva talet är fortfarande basfallet.
        <Sidenote>Intervallen gäller bara de numeriska antagandena. De strukturella antagandena varierar inte.</Sidenote>
      </p>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {methods.map(({ name, u }) => (
          <li key={name} style={{ marginBottom: "0.9rem", fontSize: "0.95rem" }}>
            <strong>{name}.</strong>{" "}
            <span className="num">
              {u.distribution}, {num(u.samples, 0)} dragningar, percentil {num(u.lower_quantile * 100, 0)} till {num(u.upper_quantile * 100, 0)}
            </span>
            <div>
              <em>Slumpas:</em> {u.sampled.length ? names(u.sampled).join("; ") + "." : "inga"}
            </div>
            <div>
              <em>Hålls på reglagets läge:</em> {u.held_at_slider_level.length ? names(u.held_at_slider_level).join("; ") + "." : "inga, allt slumpas"}
            </div>
          </li>
        ))}
      </ul>

      <h3 className="sc">Strukturella antaganden</h3>
      <p>Antaganden om modellens form. De saknar siffror och ingår därför inte i tornadon.</p>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {assumptions.structural.map((s) => (
          <li key={s.id} style={{ marginBottom: "0.8rem", fontSize: "0.95rem" }}>
            {s.description}
            <div style={{ color: "var(--ink-2)", fontSize: "0.9rem" }}>
              <em>Om det inte håller:</em> {s.consequence}
            </div>
          </li>
        ))}
      </ul>

      <h3 className="sc">Profiler</h3>
      <ul style={{ listStyle: "none", padding: 0, fontSize: "0.95rem" }}>
        {profiles.profiles.map((p) => (
          <li key={p.id} style={{ marginBottom: "0.4rem" }}>
            <LabelTag label={p.label} /> <strong>{p.id}</strong>: {p.description}
          </li>
        ))}
      </ul>

      <h3 className="sc">Härkomst för det här bygget</h3>
      <dl className="num" style={{ display: "grid", gridTemplateColumns: "auto 1fr", columnGap: "1.5rem", rowGap: "0.2rem" }}>
        <dt style={{ color: "var(--ink-2)" }}>seed</dt>
        <dd style={{ margin: 0 }}>{meta.seed}</dd>
        <dt style={{ color: "var(--ink-2)" }}>datahash</dt>
        <dd style={{ margin: 0, wordBreak: "break-all" }}>{meta.data_hash}</dd>
        <dt style={{ color: "var(--ink-2)" }}>git-commit</dt>
        <dd style={{ margin: 0, wordBreak: "break-all" }}>
          <a href={`${REPO}/commit/${meta.git_commit}`}>{meta.git_commit.slice(0, 10)}</a>
          {meta.git_dirty && <span style={{ color: "var(--red)" }}> (oincheckade ändringar)</span>}
        </dd>
        <dt style={{ color: "var(--ink-2)" }}>motor</dt>
        <dd style={{ margin: 0 }}>{meta.engine_version}</dd>
      </dl>
    </Section>
  );
}
