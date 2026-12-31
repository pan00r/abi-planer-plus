import { formatGrade } from '@/rules'
import { COLUMNS, EXAM_FORM, type Model, type Row } from './model'
import { Details, EntryDrawer, EntryForm, keyOf, Notice, ResultButton, Shell, useMedia } from './shared'
import './heft.css'

/** Squared paper. The grades sit in the boxes, the result is written in the margin. */
export function Heft({ m }: { m: Model }) {
  const wide = useMedia('(min-width: 1000px)')
  return (
    <Shell m={m} className="heft">
      <div className="heft-page">
        <main>
          <Section m={m} title="Abiturfächer" rows={m.examRows} head />
          <Section m={m} title="Weitere Fächer" rows={m.otherRows} />
          <p className="heft-key"><span className="res" data-counts data-kind="zeugnis"><span className="num">11</span></span> zählt
            <span className="res" data-kind="zeugnis"><span className="num">11</span></span> zählt nicht
            <span className="res" data-counts data-kind="prognose"><span className="num">11</span></span> Prognose</p>
        </main>
        <aside>
          {wide && m.selected
            ? <div className="heft-card"><EntryForm key={keyOf(m.selected)} m={m} cell={m.selected} /></div>
            : <Margin m={m} />}
        </aside>
      </div>
      {!wide && <EntryDrawer m={m} />}
    </Shell>
  )
}

function Section({ m, title, rows, head }: { m: Model; title: string; rows: Row[]; head?: boolean }) {
  return (
    <section>
      <div className="heft-row heft-head"><h2>{title}</h2>{COLUMNS.map((c) => <span key={c}>{(head || c !== 'Abitur') && c}</span>)}</div>
      {rows.map((r) => (
        <div key={r.id} className="heft-row" role="group" aria-label={r.name}>
          <span className="heft-name"><span>{r.name}</span>{r.exam && <small>{r.leistungsfach ? 'Leistungsfach, ' : ''}{EXAM_FORM[r.exam]}</small>}</span>
          {COLUMNS.map((c, i) => <ResultButton key={c} m={m} row={r} index={i} />)}
        </div>
      ))}
    </section>
  )
}

function Margin({ m }: { m: Model }) {
  const { p, grade, status } = m
  return (
    <div className="heft-margin">
      {grade !== null && <>
        <p className="heft-label">Voraussichtliche Abiturnote</p>
        <p className="heft-grade">{formatGrade(grade)}</p>
        <p className="heft-sum"><span>Halbjahre</span><b>{p.blockI}</b><span>Prüfungen</span><b>{p.blockII}</b><span>Zusammen</span><b>{p.total}</b></p>
        <p>{status.kind === 'ok' && status.text}</p>
      </>}
      <Notice m={m} />
      <Details m={m} />
    </div>
  )
}
