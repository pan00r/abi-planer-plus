import { halfYearKind, hasPracticalPart, TERM_NAMES, type Explanation, type HalfYearGrades, type SmallGrade, type Term, type TermEntry } from '@/rules'
import { nameOf, type CellRef, type Model } from './model'

export interface Slot { key: string; label: string; value?: number; set: (p: number | undefined) => void; weight?: number; setWeight?: (w: number) => void; add?: boolean }
export interface SlotGroup { label: string; slots: Slot[] }
export interface EntryMode { id: string; label: string; groups: SlotGroup[]; note?: string }
export interface EntryModel {
  title: string
  modes: EntryMode[]
  initialMode: string
  result?: { label: string; points: number; suffix: string; explanation: Explanation }
}
type Source = Pick<Model, 'data' | 'p' | 'update'>

const field = (label: string, key: string, value: number | undefined, set: Slot['set']): SlotGroup => ({ label, slots: [{ key, label, value, set }] })

export function entryModel(ref: CellRef, m: Source): EntryModel {
  if (ref.col === 'paper') return seminarEntry(m)
  if (ref.col === 'exam') return examEntry(ref.subject, m)
  return termEntry(ref.subject, ref.col, m)
}

function termEntry(id: string, term: Term, { data, p, update }: Source): EntryModel {
  const entry = data.entries[id]?.[term]
  const change = (f: (e: TermEntry) => void) => update((d) => f(((d.entries[id] ??= {})[term] ??= {})))
  const changeGrades = (f: (g: HalfYearGrades) => void) => change((e) => f((e.grades ??= { klein: [] })))
  const one = (label: string, key: 'schulaufgabe' | 'projekt') => field(label, key, entry?.grades?.[key], (v) => changeGrades((g) => { g[key] = v }))
  const many = (label: string, key: 'klein' | 'praxis' | 'theorieKlein'): SlotGroup => {
    const list: SmallGrade[] = entry?.grades?.[key] ?? []
    return { label, slots: [
      ...list.map((s, i): Slot => ({
        key: `${key}-${i}`, label: `${label} ${i + 1}`, value: s.points, weight: s.weight,
        set: (v) => changeGrades((g) => { const l = (g[key] ??= []); if (v === undefined) l.splice(i, 1); else l[i]!.points = v }),
        setWeight: (w) => changeGrades((g) => { g[key]![i]!.weight = w }),
      })),
      { key: `${key}-${list.length}`, label, add: true, set: (v) => { if (v !== undefined) changeGrades((g) => { (g[key] ??= []).push({ points: v, weight: 1 }) }) } },
    ] }
  }
  const small = many('Kleine Leistungsnachweise', 'klein')
  const exam = one('Schulaufgabe', 'schulaufgabe')
  const groups = {
    standard: [exam, small],
    kleinOnly: [small],
    kunstLF: [exam, one('Künstlerisches Projekt', 'projekt'), small],
    musikLF: [exam, one('Praktische Prüfung', 'projekt'), small],
    sport: [many('Praxis', 'praxis'), small],
    sportLF: [many('Praxis', 'praxis'), small, one('Schulaufgabe Sporttheorie', 'schulaufgabe'), many('Kleine Leistungsnachweise Sporttheorie', 'theorieKlein')],
  }[halfYearKind(id, term, data.plan.leistungsfach)]
  const value = p.values[id]?.[term]
  return {
    title: `${nameOf(id)} ${TERM_NAMES[term]}`,
    initialMode: entry?.report !== undefined ? 'report' : entry?.forecast !== undefined ? 'forecast' : 'grades',
    modes: [
      { id: 'grades', label: 'Einzelnoten', groups, note: entry?.report !== undefined ? `Im Zeugnis stehen ${entry.report} Punkte. Die zählen, nicht die Einzelnoten.` : undefined },
      { id: 'report', label: 'Zeugnis', groups: [field('Punkte im Zeugnis', 'report', entry?.report, (v) => change((e) => { e.report = v }))] },
      { id: 'forecast', label: 'Prognose', groups: [field('Deine Prognose', 'forecast', entry?.forecast, (v) => change((e) => { e.forecast = v }))] },
    ],
    result: value && { label: 'Halbjahresleistung', points: value.points, suffix: value.kind === 'prognose' ? 'Punkte (Prognose)' : 'Punkte', explanation: value.explanation },
  }
}

function examEntry(id: string, { data, p, update }: Source): EntryModel {
  const x = data.exams[id]
  const change = (f: (e: NonNullable<typeof x>) => void) => update((d) => f((d.exams[id] ??= {})))
  const written = data.plan.exams.find((e) => e.subject === id)?.form === 'written'
  const practical = hasPracticalPart(id, data.plan.leistungsfach)
  const part = (label: string, key: 'practical' | 'additional') => field(label, key, x?.result?.[key], (v) => change((e) => { if (e.result) e.result[key] = v }))
  const value = p.exams[id]
  return {
    title: `${nameOf(id)} Abiturprüfung`,
    initialMode: x?.result ? 'result' : 'forecast',
    modes: [
      { id: 'forecast', label: 'Schätzung', groups: [field('Deine Schätzung', 'forecast', x?.forecast, (v) => change((e) => { e.forecast = v }))] },
      { id: 'result', label: 'Echtes Ergebnis', groups: [
        field(practical ? 'Theorie' : 'Ergebnis', 'main', x?.result?.main, (v) => change((e) => { e.result = v === undefined ? undefined : { ...e.result, main: v } })),
        ...(x?.result && practical ? [part('Praxis', 'practical')] : []),
        ...(x?.result && written ? [part('Mündliche Zusatzprüfung', 'additional')] : []),
      ] },
    ],
    result: value && { label: 'Zählt vierfach', points: value.result, suffix: 'von 60', explanation: value.explanation },
  }
}

function seminarEntry({ data, p, update }: Source): EntryModel {
  const part = (label: string, key: 'paper' | 'talk') => field(label, key, data.seminar[key], (v) => update((d) => { d.seminar[key] = v }))
  const value = p.seminarPaper
  return {
    title: 'Seminararbeit', initialMode: 'parts',
    modes: [{ id: 'parts', label: 'Ergebnisse', groups: [part('Abgelieferte Arbeit', 'paper'), part('Prüfungsgespräch', 'talk')] }],
    result: value ? { label: 'Gesamtleistung', points: value.points, suffix: value.kind === 'prognose' ? 'von 30 (Prognose)' : 'von 30', explanation: value.explanation } : undefined,
  }
}
