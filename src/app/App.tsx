import { useCallback, useMemo, useState } from 'react'
import {
  allowedForms, formatGrade, project, RULES, subject, target, TERM_NAMES, TERMS, W_SEMINAR,
  type Explanation, type Projection, type StudentData, type Term, type Value,
} from '../rules'
import { demo } from './demo'
import { ExamPanel, SeminarPanel, TermPanel } from './EntryPanel'
import { Explain } from './Explain'
import { Mascot, type MascotKind } from './Mascot'

export type Cell = { subject: string; col: Term | 'exam' | 'paper' }
type Side = { type: 'summary'; sheet?: boolean } | { type: 'cell'; cell: Cell } | { type: 'explain'; explanation: Explanation }
type Update = (change: (d: StudentData) => void) => void
const PAGES = ['Noten', 'Einbringung', 'Ziel', 'Fächer'] as const
export const nameOf = (id: string) => (id === W_SEMINAR ? 'W-Seminar' : subject(id).name)

export function App() {
  const [data, setData] = useState(demo)
  const [page, setPage] = useState<(typeof PAGES)[number]>('Noten')
  const [side, setSide] = useState<Side>({ type: 'summary' })
  const [mascot, setMascot] = useState<MascotKind>('wolpertinger')
  const p = useMemo(() => project(data), [data])
  const update = useCallback<Update>((change) => setData((d) => { const n = structuredClone(d); change(n); return n }), [])
  const close = useCallback(() => setSide({ type: 'summary' }), [])
  const cell = side.type === 'cell' ? side.cell : null
  const failed = p.problems.length + [...p.admission, ...p.passing].filter((c) => !c.ok).length

  return (
    <div className="app">
      <header className="top">
        <span className="brand"><Mascot kind={mascot} size={34} />Abi-Planer Plus</span>
        <nav aria-label="Bereiche">
          {PAGES.map((x) => (
            <button key={x} aria-current={page === x ? 'page' : undefined} onClick={() => { setPage(x); close() }}>{x}</button>
          ))}
        </nav>
      </header>
      <main>
        {page === 'Noten' && <Grades data={data} p={p} active={cell} open={(c) => setSide({ type: 'cell', cell: c })} />}
        {page === 'Einbringung' && <Counting p={p} />}
        {page === 'Ziel' && <Target data={data} p={p} />}
        {page === 'Fächer' && <Subjects data={data} p={p} update={update} />}
      <div className="proto">
        Prototyp mit Beispieldaten. Maskottchen:
        {(['wolpertinger', 'marker', 'blatt'] as const).map((k) => (
          <button key={k} aria-pressed={mascot === k} onClick={() => setMascot(k)}>{{ wolpertinger: 'Wolpertinger', marker: 'Textmarker', blatt: 'Blatt' }[k]}</button>
        ))}
      </div>
      </main>
      <aside aria-label="Ergebnis">
        <button className="grade" disabled={!p.gradeExplanation} onClick={() => p.gradeExplanation && setSide({ type: 'explain', explanation: p.gradeExplanation })}>
          <span>{failed && p.total !== null ? 'So noch kein Abitur' : 'Voraussichtliche Abiturnote'}</span>
          <strong>{p.grade === null || failed ? '–' : formatGrade(p.grade)}</strong>
          <span className="points">{p.total === null ? 'Noch nicht berechenbar' : `${p.total} von 900 Punkten`}</span>
        </button>
        <button className={`status quiet ${failed ? 'bad' : ''}`} onClick={() => setSide({ type: 'summary', sheet: true })}>
          {failed ? 'Achtung, das reicht noch nicht' : p.total === null ? 'Es fehlen Angaben' : 'Alle Bedingungen erfüllt'}
        </button>
        <div className={`side ${side.type} ${side.type === 'summary' && !side.sheet ? 'resting' : ''}`} key={cell ? `${cell.subject}${cell.col}` : side.type}>
          {side.type === 'summary' && side.sheet && <PanelHead title="Übersicht" close={close} />}
          {side.type === 'summary' && <Summary p={p} explain={(explanation) => setSide({ type: 'explain', explanation })} mascot={mascot} />}
          {side.type === 'explain' && <><PanelHead title={side.explanation.title} close={close} /><Explain e={side.explanation} open /></>}
          {cell && <>
            <PanelHead title={cell.col === 'paper' ? 'Seminararbeit' : `${nameOf(cell.subject)} ${cell.col === 'exam' ? 'Prüfung' : TERM_NAMES[cell.col]}`} close={close} />
            {cell.col === 'exam' ? <ExamPanel id={cell.subject} data={data} p={p} update={update} />
              : cell.col === 'paper' ? <SeminarPanel data={data} p={p} update={update} />
              : <TermPanel id={cell.subject} term={cell.col} data={data} p={p} update={update} />}
          </>}
        </div>
      </aside>
    </div>
  )
}

function PanelHead({ title, close }: { title: string; close: () => void }) {
  return <div className="panel-head"><h2>{title}</h2><button className="quiet" onClick={close}>Fertig</button></div>
}

const KIND = { zeugnis: 'aus dem Zeugnis', berechnet: 'aus Einzelnoten berechnet', prognose: 'Prognose' }
function Points({ v, counts, label, active, onClick, tag, outOf }: { outOf?: number; v?: Value; counts: boolean; label: string; active: boolean; onClick: () => void; tag?: string }) {
  return (
    <button
      className={`pt ${v?.kind ?? 'empty'} ${counts ? 'counts' : ''}`} aria-pressed={active} onClick={onClick}
      aria-label={`${label}: ${v ? `${v.points} Punkte, ${KIND[v.kind]}, ${counts ? 'zählt' : 'zählt nicht'}` : 'noch leer'}`}
    ><span>{v ? v.points : '+'}{v && outOf && <small>/{outOf}</small>}</span>{tag && <small>{tag}</small>}</button>
  )
}

function Grades({ data, p, active, open }: { data: StudentData; p: Projection; active: Cell | null; open: (c: Cell) => void }) {
  const counted = new Set(p.selection?.picks.map((x) => `${x.subject}:${x.term}`))
  const rows = [...data.plan.courses.map((c) => ({ id: c.subject, terms: c.terms as boolean[] })), { id: W_SEMINAR, terms: [true, true, false, false] }]
  const is = (s: string, col: Cell['col']) => active?.subject === s && active.col === col
  return (
    <section className="grades">
      <h1 className="sr">Noten</h1>
      <div className="row head" aria-hidden="true"><span />{TERM_NAMES.map((t) => <span key={t}>{t}</span>)}<span>Abitur</span></div>
      {rows.map(({ id, terms }) => {
        const exam = data.plan.exams.find((e) => e.subject === id)
        return (
          <div className="row" key={id} role="group" aria-label={nameOf(id)}>
            <span className="subject"><span>{nameOf(id)}</span>{id === data.plan.leistungsfach && <em>Leistungsfach</em>}</span>
            {TERMS.map((t) => id === W_SEMINAR && t === 2
              ? <Points key={t} v={p.seminarPaper ?? undefined} counts label="Seminararbeit, von 30" active={is(id, 'paper')} onClick={() => open({ subject: id, col: 'paper' })} outOf={30} />
              : terms[t]
                ? <Points key={t} v={p.values[id]?.[t]} counts={id === W_SEMINAR || counted.has(`${id}:${t}`)} label={`${nameOf(id)} ${TERM_NAMES[t]}`} active={is(id, t)} onClick={() => open({ subject: id, col: t })} />
                : <span key={t} className="none" />)}
            {exam
              ? <Points v={p.exams[id]} counts label={`${nameOf(id)} Prüfung`} active={is(id, 'exam')} onClick={() => open({ subject: id, col: 'exam' })} tag={exam.form === 'written' ? 'schriftl.' : 'mündl.'} />
              : <span className="none" />}
          </div>
        )
      })}
      <p className="legend">
        <span><i className="pt counts zeugnis"><span>11</span></i> zählt</span>
        <span><i className="pt zeugnis"><span>11</span></i> zählt nicht</span>
        <span><i className="pt prognose"><span>11</span></i> Prognose</span>
      </p>
    </section>
  )
}

function Summary({ p, explain, mascot }: { p: Projection; explain: (e: Explanation) => void; mascot: MascotKind }) {
  if (p.total === null) return (
    <div className="note"><Mascot kind={mascot} />
      {p.problems.length ? <ul>{p.problems.map((x) => <li key={x.text}>{x.text}</li>)}</ul>
        : <p>Trag für diese Fächer mindestens ein Ergebnis ein: {p.needsEstimate.map(nameOf).join(', ')}.</p>}
    </div>
  )
  const failed = [...p.admission, ...p.passing].filter((c) => !c.ok)
  const ok = !failed.length && !p.problems.length
  const openTerms = Object.values(p.values).flatMap((v) => Object.values(v)).filter((v) => v?.kind === 'prognose').length
  const examsOpen = Object.values(p.exams).some((e) => e.kind === 'prognose')
  const blocks = [{ name: 'Halbjahre', value: p.blockI!, max: 600 }, { name: 'Prüfungen', value: p.blockII!, max: 300 }]
  return <>
    {examsOpen && ok && <p>Die Note gilt, wenn deine Prüfungen so laufen wie deine Halbjahre. Tippe auf eine Prüfung, um sie zu ändern.</p>}
    {blocks.map((b) => (
      <button key={b.name} className="block" onClick={() => explain(p.gradeExplanation!)}>
        <span>{b.name}</span><span><b>{b.value}</b> von {b.max}</span>
        <span className="bar"><i style={{ transform: `scaleX(${b.value / b.max})` }} /></span>
      </button>
    ))}
    <p>{openTerms ? `${openTerms} Halbjahre sind noch Prognose.` : 'Alle Halbjahre sind eingetragen.'}{' '}{ok && p.gradeExplanation?.notes?.[0]}</p>
    <div className={ok ? 'note' : 'note warn'}>
      {ok && <Mascot kind={mascot} />}
      {p.problems.length ? <p>{p.problems[0]!.text}</p>
        : failed.length ? <div><b>Das reicht so noch nicht:</b><ul>{failed.map((c) => <li key={c.id}>{c.label}. Du hast {c.actual}.</li>)}</ul></div>
        : <p>Zulassung und Bestehen: Mit diesen Werten erfüllst du alle Bedingungen.</p>}
    </div>
    <details><summary>Alle Bedingungen</summary>
      <ul className="checks">{[...p.admission, ...p.passing].map((c) => <li key={c.id} className={c.ok ? '' : 'bad'}><span>{c.label}</span><b>{c.actual}</b></li>)}</ul>
    </details>
    <p className="fine">Ohne Gewähr. Verbindlich ist die Auskunft deiner Schule.</p>
  </>
}

function Counting({ p }: { p: Projection }) {
  const s = p.selection
  if (!s) return <section className="page"><h1>Einbringung</h1><p>Sobald alle Fächer einen Wert haben, siehst du hier deine 40 Ergebnisse.</p></section>
  const order = Object.keys(p.values)
  const picks = [...s.picks].sort((a, b) => order.indexOf(a.subject) - order.indexOf(b.subject) || a.term - b.term)
  const groups = [
    { title: 'Abiturfächer, Deutsch und Mathematik', rule: 'E2', items: picks.filter((x) => x.ruleIds.includes('E2')) },
    { title: 'Weitere Pflichtfächer', rule: 'E3', items: picks.filter((x) => x.reason === 'pflicht' && !x.ruleIds.includes('E2')) },
    { title: 'Freie Plätze', rule: 'E8', items: picks.filter((x) => x.reason === 'frei') },
    { title: 'Optionsregel', rule: 'E9', items: picks.filter((x) => x.reason === 'ersatz') },
  ].filter((g) => g.items.length)
  const tile = (x: { subject: string; term: Term; points: number }, counts: boolean) => (
    <li key={`${x.subject}${x.term}`}><span className={`pt ${counts ? 'counts' : ''} ${p.values[x.subject]?.[x.term]?.kind}`}><span>{x.points}</span></span><span>{subject(x.subject).name}<small>{TERM_NAMES[x.term]}</small></span></li>
  )
  const o = s.option
  return (
    <section className="page">
      <h1>Diese 40 Ergebnisse zählen</h1>
      <p>Es ist die beste erlaubte Auswahl aus deinen Werten: {s.total} von 600 Punkten.</p>
      {groups.map((g) => (
        <div key={g.title} className="group">
          <h2>{g.title} <span>{g.items.length}</span></h2>
          <p>{RULES[g.rule]!.text}{g.rule === 'E9' && o?.dropped && ` Hier ersetzt ${subject(o.replacement!.subject).name} ${TERM_NAMES[o.replacement!.term]} (${o.replacement!.points}) das Ergebnis ${subject(o.subject).name} ${TERM_NAMES[o.dropped.term]} (${o.dropped.points}).`}</p>
          <ul className="tiles">{g.items.map((x) => tile(x, true))}</ul>
        </div>
      ))}
      <div className="group"><h2>W-Seminar und Seminararbeit <span>4</span></h2><p>{RULES.E7!.text} {RULES.H9!.text}</p></div>
      <div className="group"><h2>Zählt nicht <span>{s.unused.length}</span></h2>
        <ul className="tiles">{s.unused.map((x) => tile(x, false))}</ul>
      </div>
    </section>
  )
}

function Target({ data, p }: { data: StudentData; p: Projection }) {
  const [t, setT] = useState(() => Math.max(10, (p.grade ?? 21) - 1))
  const r = useMemo(() => target(data, t), [data, t])
  if (!r) return <section className="page"><h1>Ziel</h1><p>Trag zuerst für jedes Fach einen Wert ein.</p></section>
  const examAverage = r.examsOnly.openExams ? Math.ceil(r.examsOnly.pointsNeeded / 4 / r.examsOnly.openExams) : 0
  return (
    <section className="page">
      <h1>Was brauchst du für diese Note?</h1>
      <div className="stepper">
        <button aria-label="Bessere Note" disabled={t <= 10} onClick={() => setT(t - 1)}>−</button>
        <output>{formatGrade(t)}</output>
        <button aria-label="Schlechtere Note" disabled={t >= 40} onClick={() => setT(t + 1)}>+</button>
      </div>
      <p>Ab {r.targetPoints} Punkten. {r.missing ? `Nach deiner Prognose fehlen noch ${r.missing}.` : 'Nach deiner Prognose erreichst du das schon.'}</p>
      <div className="goals">
        <div><h2>In allem, was noch offen ist</h2>
          {r.everywhere.level === null ? <p className="big no">Nicht mehr möglich</p> : <p className="big"><b>{r.everywhere.level}</b> Punkte reichen</p>}
          <p>{r.everywhere.openTerms} Halbjahre und {r.everywhere.openExams} Prüfungen sind noch offen. Gemeint sind überall mindestens so viele Punkte.</p>
        </div>
        <div><h2>Nur in den Prüfungen</h2>
          {r.examsOnly.level === null ? <p className="big no">Allein damit nicht möglich</p> : <p className="big"><b>{r.examsOnly.level}</b> Punkte je Prüfung reichen</p>}
          <p>{r.examsOnly.level === null
            ? `Du bräuchtest im Schnitt etwa ${examAverage} Punkte je Prüfung. Mehr als 15 gibt es nicht.`
            : 'Wenn deine Halbjahre so ausgehen wie in der Prognose.'}</p>
        </div>
      </div>
    </section>
  )
}

function Subjects({ data, p, update }: { data: StudentData; p: Projection; update: Update }) {
  const { plan } = data
  return (
    <section className="page">
      <h1>Fächer und Abitur</h1>
      <p>Drei Prüfungen sind schriftlich, zwei mündlich. Änderungen werden sofort geprüft.</p>
      {p.problems.length > 0 && <div className="note warn"><ul>{p.problems.map((x) => <li key={x.text}>{x.text}</li>)}</ul></div>}
      <ul className="courses">{plan.courses.map((c) => {
        const forms = c.terms.every(Boolean) ? allowedForms(c.subject, plan.leistungsfach) : []
        const now = plan.exams.find((e) => e.subject === c.subject)?.form ?? 'none'
        return (
          <li key={c.subject}><span>{subject(c.subject).name}{c.subject === plan.leistungsfach && <em> Leistungsfach</em>}{!c.terms[2] && <em> nur 12. Klasse</em>}</span>
            {forms.length > 0 && <span className="seg" role="group" aria-label={`Abitur in ${subject(c.subject).name}`}>
              {(['none', 'written', 'oral'] as const).filter((f) => f === 'none' || forms.includes(f)).map((f) => (
                <button key={f} aria-pressed={now === f} onClick={() => update((d) => {
                  d.plan.exams = d.plan.exams.filter((e) => e.subject !== c.subject)
                  if (f !== 'none') d.plan.exams.push({ subject: c.subject, form: f })
                })}>{{ none: 'kein Abitur', written: 'schriftlich', oral: 'mündlich' }[f]}</button>
              ))}</span>}
          </li>
        )
      })}</ul>
    </section>
  )
}
