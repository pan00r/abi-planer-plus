import { useEffect, useRef, useState } from 'react'
import { halfYearKind, hasPracticalPart, type HalfYearGrades, type Projection, type SmallGrade, type StudentData, type Term } from '../rules'
import { Explain } from './Explain'

type Update = (change: (d: StudentData) => void) => void
interface Slot { key: string; label: string; value?: number; set: (p: number | undefined) => void; weight?: number; setWeight?: (w: number) => void; add?: boolean }
interface SlotGroup { label: string; slots: Slot[] }

/** All fields share one keypad: pick a field, tap the points. A new small grade is ready straight away. */
function Entry({ groups }: { groups: SlotGroup[] }) {
  const slots = groups.flatMap((g) => g.slots)
  const [key, setKey] = useState(() => (slots.find((s) => s.value === undefined) ?? slots[0])!.key)
  const slot = slots.find((s) => s.key === key) ?? slots[0]!
  const typed = useRef({ text: '', at: 0 })
  const enter = (p: number, advance: boolean) => {
    slot.set(p)
    if (!advance) return
    const i = slots.indexOf(slot)
    const next = slot.add ? undefined : slots.slice(i + 1).find((s) => s.value === undefined)
    if (slot.add) setKey(slot.key.replace(/\d+$/, (n) => String(Number(n) + 1)))
    else if (next) setKey(next.key)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Backspace') return slot.set(undefined)
      if (!/^\d$/.test(e.key)) return
      // "1" followed quickly by a second digit means 10 to 15.
      const { text, at } = typed.current
      const joined = Date.now() - at < 900 ? text + e.key : e.key
      const value = Number(joined) <= 15 ? joined : e.key
      typed.current = { text: value, at: Date.now() }
      enter(Number(value), false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  return (
    <div className="entry">
      {groups.map((g) => (
        <div key={g.label} className="field"><span>{g.label}</span>
          <div>{g.slots.map((s) => (
            <button key={s.key} className="slot" aria-pressed={s.key === slot.key} aria-label={s.add ? `${g.label}: neue Note` : `${s.label}: ${s.value ?? 'leer'}`} onClick={() => setKey(s.key)}>
              {s.value ?? (s.add ? '+' : '–')}{s.weight !== undefined && s.weight !== 1 && <small>×{String(s.weight).replace('.', ',')}</small>}
            </button>
          ))}</div>
        </div>
      ))}
      <div className="pad" role="group" aria-label={`Punkte für ${slot.label}`}>
        {Array.from({ length: 16 }, (_, i) => 15 - i).map((n) => <button key={n} aria-pressed={slot.value === n} onClick={() => enter(n, true)}>{n}</button>)}
      </div>
      <div className="slot-tools">
        {slot.setWeight && slot.value !== undefined && <label>Zählt
          <select value={slot.weight} onChange={(e) => slot.setWeight!(Number(e.target.value))}>
            {[0.5, 1, 1.5, 2, 3].map((w) => <option key={w} value={w}>{String(w).replace('.', ',')}-fach</option>)}
          </select></label>}
        {slot.value !== undefined && <button className="quiet" onClick={() => slot.set(undefined)}>Löschen</button>}
      </div>
    </div>
  )
}

export function TermPanel({ id, term, data, p, update }: { id: string; term: Term; data: StudentData; p: Projection; update: Update }) {
  const entry = data.entries[id]?.[term]
  const [mode, setMode] = useState<'grades' | 'report' | 'forecast'>(entry?.report !== undefined ? 'report' : entry?.forecast !== undefined ? 'forecast' : 'grades')
  const kind = halfYearKind(id, term, data.plan.leistungsfach)
  const change = (f: (e: NonNullable<typeof entry>) => void) => update((d) => { f(((d.entries[id] ??= {})[term] ??= {})) })
  const changeGrades = (f: (g: HalfYearGrades) => void) => change((e) => f((e.grades ??= { klein: [] })))
  const g = entry?.grades

  const one = (label: string, field: 'schulaufgabe' | 'projekt'): SlotGroup => ({
    label, slots: [{ key: field, label, value: g?.[field], set: (v) => changeGrades((x) => { x[field] = v }) }],
  })
  const many = (label: string, field: 'klein' | 'praxis' | 'theorieKlein'): SlotGroup => {
    const list: SmallGrade[] = g?.[field] ?? []
    return {
      label, slots: [
        ...list.map((s, i): Slot => ({
          key: `${field}-${i}`, label: `${label} ${i + 1}`, value: s.points, weight: s.weight,
          set: (v) => changeGrades((x) => { const l = (x[field] ??= []); v === undefined ? l.splice(i, 1) : (l[i]!.points = v) }),
          setWeight: (w) => changeGrades((x) => { x[field]![i]!.weight = w }),
        })),
        { key: `${field}-${list.length}`, label, add: true, set: (v) => v !== undefined && changeGrades((x) => { (x[field] ??= []).push({ points: v, weight: 1 }) }) },
      ],
    }
  }
  const small = many('Kleine Leistungsnachweise', 'klein')
  const groups: SlotGroup[] = {
    standard: [one('Schulaufgabe', 'schulaufgabe'), small],
    kleinOnly: [small],
    kunstLF: [one('Schulaufgabe', 'schulaufgabe'), one('Künstlerisches Projekt', 'projekt'), small],
    musikLF: [one('Schulaufgabe', 'schulaufgabe'), one('Praktische Prüfung', 'projekt'), small],
    sport: [many('Praxis', 'praxis'), small],
    sportLF: [many('Praxis', 'praxis'), small, one('Schulaufgabe Sporttheorie', 'schulaufgabe'), many('Kleine Leistungsnachweise Sporttheorie', 'theorieKlein')],
  }[kind]
  const single = (label: string, field: 'report' | 'forecast'): SlotGroup[] =>
    [{ label, slots: [{ key: field, label, value: entry?.[field], set: (v) => change((e) => { e[field] = v }) }] }]
  const v = p.values[id]?.[term]
  return <>
    <div className="seg" role="group" aria-label="Art der Eingabe">
      {([['grades', 'Einzelnoten'], ['report', 'Zeugnis'], ['forecast', 'Prognose']] as const).map(([m, label]) => (
        <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{label}</button>
      ))}
    </div>
    {mode === 'grades' ? <Entry groups={groups} /> : <Entry key={mode} groups={single(mode === 'report' ? 'Punkte im Zeugnis' : 'Deine Prognose', mode)} />}
    {mode === 'grades' && entry?.report !== undefined && <p>Im Zeugnis stehen {entry.report} Punkte. Die zählen, nicht die Einzelnoten.</p>}
    {v && <><p className="result">Halbjahresleistung <b>{v.points}</b>{v.kind === 'prognose' && ' (Prognose)'}</p><Explain e={v.explanation} /></>}
  </>
}

export function ExamPanel({ id, data, p, update }: { id: string; data: StudentData; p: Projection; update: Update }) {
  const x = data.exams[id]
  const [mode, setMode] = useState<'forecast' | 'result'>(x?.result ? 'result' : 'forecast')
  const change = (f: (e: NonNullable<typeof x>) => void) => update((d) => { f((d.exams[id] ??= {})) })
  const written = data.plan.exams.find((e) => e.subject === id)?.form === 'written'
  const practical = hasPracticalPart(id, data.plan.leistungsfach)
  const part = (label: string, f: 'practical' | 'additional'): SlotGroup =>
    ({ label, slots: [{ key: f, label, value: x?.result?.[f], set: (v) => change((e) => { if (e.result) e.result[f] = v }) }] })
  const groups: SlotGroup[] = mode === 'forecast'
    ? [{ label: 'Deine Schätzung', slots: [{ key: 'forecast', label: 'Deine Schätzung', value: x?.forecast, set: (v) => change((e) => { e.forecast = v }) }] }]
    : [
        { label: practical ? 'Theorie' : 'Ergebnis', slots: [{ key: 'main', label: 'Ergebnis', value: x?.result?.main, set: (v) => change((e) => { e.result = v === undefined ? undefined : { ...e.result, main: v } }) }] },
        ...(x?.result && practical ? [part('Praxis', 'practical')] : []),
        ...(x?.result && written ? [part('Mündliche Zusatzprüfung', 'additional')] : []),
      ]
  const v = p.exams[id]
  return <>
    <div className="seg" role="group" aria-label="Art der Eingabe">
      <button aria-pressed={mode === 'forecast'} onClick={() => setMode('forecast')}>Schätzung</button>
      <button aria-pressed={mode === 'result'} onClick={() => setMode('result')}>Echtes Ergebnis</button>
    </div>
    <Entry key={mode} groups={groups} />
    {v && <><p className="result">Zählt vierfach <b>{v.result}</b> von 60</p><Explain e={v.explanation} /></>}
  </>
}

export function SeminarPanel({ data, p, update }: { data: StudentData; p: Projection; update: Update }) {
  const slot = (label: string, f: 'paper' | 'talk'): SlotGroup =>
    ({ label, slots: [{ key: f, label, value: data.seminar[f], set: (v) => update((d) => { d.seminar[f] = v }) }] })
  return <>
    <Entry groups={[slot('Abgelieferte Arbeit', 'paper'), slot('Prüfungsgespräch', 'talk')]} />
    {p.seminarPaper && <><p className="result">Gesamtleistung <b>{p.seminarPaper.points}</b> von 30{p.seminarPaper.kind === 'prognose' && ' (Prognose)'}</p><Explain e={p.seminarPaper.explanation} /></>}
  </>
}
