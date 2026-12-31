import { isEntered, RULES, subject, TERM_NAMES, TERMS, W_SEMINAR, type Item, type Projection, type Value } from '@/rules'
import { nameOf, type Model } from '../model'
import { Leader, Notice, Points, TableHead } from '../parts'

const count = (n: number) => `${n} ${n === 1 ? 'Ergebnis' : 'Ergebnisse'}`
const sumOf = (items: Item[]) => items.reduce((n, x) => n + x.points, 0)
const describe = (x: Item) => `${subject(x.subject).name} ${TERM_NAMES[x.term]}`

/** Which 40 results count, grouped by the rule that puts them there. */
export function Einbringung({ m }: { m: Model }) {
  const { p } = m
  const s = p.selection
  if (!s) return <div className="title"><h1>Noch keine Auswahl</h1><Notice m={m} /></div>

  const groups = [
    { title: 'Deutsch, Mathematik und Abiturfächer', rule: 'E2', items: s.picks.filter((x) => x.ruleIds.includes('E2')) },
    { title: 'Weitere Pflichtfächer', rule: 'E3', items: s.picks.filter((x) => x.reason === 'pflicht' && !x.ruleIds.includes('E2')) },
    { title: 'Freie Plätze', rule: 'E8', items: s.picks.filter((x) => x.reason === 'frei') },
    { title: 'Optionsregel', rule: 'E9', items: s.picks.filter((x) => x.reason === 'ersatz') },
  ].filter((g) => g.items.length)
  const known = (x: Item) => isEntered(p.values[x.subject]?.[x.term])
  const unused = s.unused.filter(known)
  const reasons = [...new Set(unused.map((x) => x.reason))]
  // Named only once both results are entered: before that the swap rests on assumed points.
  const swap = s.option?.dropped && s.option.replacement && known(s.option.dropped) && known(s.option.replacement)
    ? ` Hier ersetzt ${describe(s.option.replacement)} das Ergebnis ${describe(s.option.dropped)}.` : ''
  const w = p.values[W_SEMINAR]!
  const seminar = [w[0]!, w[1]!, p.seminarPaper!]
  const seminarSum = seminar.filter(isEntered).reduce((n, v) => n + v.points, 0)
  const picked = s.picks.filter(known)
  // The Seminararbeit counts as two results.
  const done = picked.length + seminar.reduce((n, v, i) => n + (isEntered(v) ? (i === 2 ? 2 : 1) : 0), 0)

  return <>
    <div className="title">
      <h1>Diese 40 Ergebnisse zählen</h1>
      <p className="figure small">{sumOf(picked) + seminarSum}<small>{done < 40 ? 'Punkte bisher' : 'von 600 Punkten'}</small></p>
      <p className="sum">{done < 40
        ? `${done} von 40 Ergebnissen sind da, ${40 - done} noch offen. Bis dahin kann sich die Auswahl ändern.`
        : 'Es ist die beste erlaubte Auswahl aus deinen Ergebnissen.'}</p>
    </div>
    <TableHead columns={[...TERM_NAMES, 'Summe']} />
    {groups.map((g) => (
      <section key={g.title}>
        <h2>{g.title} <small>{count(g.items.length)}</small></h2>
        <p className="hint">{RULES[g.rule]!.text.replace('Optionsregel: ', '')}{g.rule === 'E9' && swap}</p>
        <Rows p={p} items={g.items} counts />
      </section>
    ))}
    <section>
      <h2>W-Seminar und Seminararbeit <small>{count(4)}</small></h2>
      <p className="hint">{RULES.E7!.text} {RULES.H9!.text}</p>
      <div className="row">
        <Leader name="W-Seminar" />
        {seminar.map((v, i) => <Result key={i} value={v} column={i === 2 ? 'Arbeit' : TERM_NAMES[i as 0 | 1]} outOf={i === 2 ? 30 : undefined} />)}
        <span />
        <span className="res total">{seminarSum || ''}</span>
      </div>
    </section>
    {reasons.length > 0 && <section>
      <h2>Zählt nicht <small>{count(unused.length)}</small></h2>
      {reasons.map((r) => <div key={r}><p className="hint">{r}</p><Rows p={p} items={unused.filter((x) => x.reason === r)} counts={false} /></div>)}
    </section>}
  </>
}

function Rows({ p, items, counts }: { p: Projection; items: Item[]; counts: boolean }) {
  const ids = Object.keys(p.values).filter((id) => items.some((x) => x.subject === id))
  return ids.map((id) => {
    const own = items.filter((x) => x.subject === id)
    const sum = sumOf(own.filter((x) => isEntered(p.values[id]![x.term])))
    return (
      <div key={id} className="row" role="group" aria-label={nameOf(id)}>
        <Leader name={nameOf(id)} />
        {TERMS.map((t) => {
          const x = own.find((i) => i.term === t)
          return x ? <Result key={t} value={p.values[id]![t]!} column={TERM_NAMES[t]} counts={counts} /> : <span key={t} />
        })}
        {counts ? <span className="res total"><span className="sr-only">Summe: </span>{sum || ''}</span> : <span />}
      </div>
    )
  })
}

/** A place that is still open shows a dash, never an assumed number. */
function Result({ value, column, outOf, counts }: { value: Value; column: string; outOf?: number; counts?: boolean }) {
  const known = isEntered(value)
  return (
    <span className="res" data-kind={known ? value.kind : 'leer'} data-counts={counts}>
      <span className="sr-only">{column}: {!known && 'noch offen'}</span>
      <span aria-hidden={!known}><Points points={known ? value.points : undefined} outOf={outOf} /></span>
    </span>
  )
}
