import { Badge } from '@/components/ui/badge'
import { FIELD_NAMES, formatGrade } from '@/rules'
import { COLUMNS, EXAM_FORM, type Model, type Row } from './model'
import { Details, EntryDrawer, Notice, ResultButton, Shell } from './shared'
import './karten.css'

/** One card per subject. The bars show at a glance how a subject develops. */
export function Karten({ m }: { m: Model }) {
  return (
    <Shell m={m} className="karten">
      <main>
        <div className="k-big">
          <Result m={m} />
          {m.examRows.map((r) => <Card key={r.id} m={m} row={r} columns={5} />)}
        </div>
        <h2>Weitere Fächer</h2>
        <div className="k-small">{m.otherRows.map((r) => <Card key={r.id} m={m} row={r} columns={4} />)}</div>
        <p className="k-key"><i data-key="counts" /> zählt <i data-key="forecast" /> zählt, Prognose <i data-key="not" /> zählt nicht</p>
        <div className="k-details"><Details m={m} /></div>
      </main>
      <EntryDrawer m={m} />
    </Shell>
  )
}

function Card({ m, row, columns }: { m: Model; row: Row; columns: number }) {
  return (
    <section className="k-card" aria-label={row.name} title={row.field ? FIELD_NAMES[row.field] : undefined}>
      <header><h3>{row.name}</h3>
        {row.leistungsfach && <Badge>LF</Badge>}{row.exam && <Badge variant="secondary">{EXAM_FORM[row.exam]}</Badge>}
      </header>
      <div className="k-bars">{COLUMNS.slice(0, columns).map((c, i) => (
        <div key={c}><ResultButton m={m} row={row} index={i}><i className="bar" /></ResultButton><small>{row.cells[i]?.column}</small></div>
      ))}</div>
    </section>
  )
}

function Result({ m }: { m: Model }) {
  const { p, grade, status } = m
  if (grade === null) return <section className="k-result" aria-label="Ergebnis"><Notice m={m} size={84} /></section>
  const parts = [{ name: 'Halbjahre', value: p.blockI!, max: 600 }, { name: 'Prüfungen', value: p.blockII!, max: 300 }]
  return (
    <section className="k-result" aria-label="Ergebnis">
      <div><p>Abiturnote</p><strong>{formatGrade(grade)}</strong></div>
      <div className="k-parts">{parts.map((x) => (
        <div key={x.name}><span>{x.name}</span><b>{x.value}</b><i><i style={{ transform: `scaleX(${x.value / x.max})` }} /></i></div>
      ))}</div>
      <p>{status.kind === 'ok' && status.text}</p>
    </section>
  )
}
