import { formatGrade } from '@/rules'
import { COLUMNS, EXAM_FORM, type Model, type Row } from './model'
import { Details, EntryForm, keyOf, Notice, ResultButton, Shell } from './shared'
import './zeugnis.css'

/** A printed document. Type does the work, entries open inside the page. */
export function Zeugnis({ m }: { m: Model }) {
  const { p, grade, status } = m
  return (
    <Shell m={m} className="zeugnis">
      <main className="sheet">
        <div className="z-title">
          <h1>{grade === null ? 'Noch keine Abiturnote' : 'Voraussichtliche Abiturnote'}</h1>
          {grade !== null && <>
            <p className="z-grade">{formatGrade(grade)}</p>
            <Seal />
            <p className="z-sum">{p.total} von 900 Punkten. Davon {p.blockI} aus den Halbjahren und {p.blockII} aus den Prüfungen. {status.kind === 'ok' && status.text}</p>
          </>}
          <Notice m={m} size={104} />
        </div>
        <div className="z-row z-head" aria-hidden="true"><span />{COLUMNS.map((c) => <span key={c}>{c}</span>)}</div>
        <Section m={m} title="Abiturfächer" rows={m.examRows} />
        <Section m={m} title="Weitere Fächer" rows={m.otherRows} />
        <p className="z-foot"><i>Kursiv:</i> Prognose. <s>Durchgestrichen:</s> zählt nicht.</p>
        <Details m={m} />
        <p className="z-foot">Ohne Gewähr. Verbindlich ist die Auskunft deiner Schule.</p>
      </main>
    </Shell>
  )
}

function Section({ m, title, rows }: { m: Model; title: string; rows: Row[] }) {
  return (
    <section>
      <h2>{title}</h2>
      {rows.map((r) => (
        <div key={r.id} role="group" aria-label={r.name}>
          <div className="z-row">
            <span className="z-name"><span>{r.name}</span>{r.exam && <small>{r.leistungsfach ? 'Leistungsfach, ' : ''}{EXAM_FORM[r.exam]}</small>}</span>
            {COLUMNS.map((c, i) => <ResultButton key={c} m={m} row={r} index={i} />)}
          </div>
          {m.selected?.subject === r.id && <div className="z-entry"><EntryForm key={keyOf(m.selected)} m={m} cell={m.selected} inPage /></div>}
        </div>
      ))}
    </section>
  )
}

function Seal() {
  return (
    <svg className="z-seal" viewBox="0 0 140 140" role="img" aria-label="Alle Bedingungen erfüllt">
      <defs><path id="z-seal-path" d="M70 70m-49 0a49 49 0 1 1 98 0a49 49 0 1 1-98 0" /></defs>
      <circle cx="70" cy="70" r="66" /><circle cx="70" cy="70" r="37" />
      <text><textPath href="#z-seal-path" textLength="300">Alle Bedingungen erfüllt ✻ Prognose ✻</textPath></text>
      <path d="M54 71l12 12 22-26" />
    </svg>
  )
}
