import {
  isPassed, project, subject, TERM_NAMES, TERMS, W_SEMINAR,
  type Check, type ExamForm, type Field, type Projection, type StudentData, type Term, type ValueKind,
} from '@/rules'

export type Col = Term | 'exam' | 'paper'
export interface CellRef { subject: string; col: Col }
export type Update = (change: (d: StudentData) => void) => void

/** Everything a design needs to draw one result. */
export interface CellView {
  ref: CellRef
  column: string
  points?: number
  outOf?: number
  kind: ValueKind | 'leer'
  counts: boolean
  /** Why the result is not used. */
  why?: string
  label: string
}
export interface Row {
  id: string
  name: string
  short: string
  field: Field | null
  leistungsfach: boolean
  exam?: ExamForm
  /** 12/1, 12/2, 13/1, 13/2, Abitur. Null where the subject has nothing. */
  cells: (CellView | null)[]
}
export type Status =
  | { kind: 'ok'; text: string }
  | { kind: 'offen'; text: string }
  | { kind: 'warnung'; reasons: string[] }

export interface Model {
  data: StudentData
  p: Projection
  update: Update
  /** Abiturfächer first, everything else after. */
  examRows: Row[]
  otherRows: Row[]
  status: Status
  checks: Check[]
  /** Null while the grade must not be shown. */
  grade: number | null
  selected: CellRef | null
  select: (ref: CellRef | null) => void
  dark: boolean
  toggleDark: () => void
}

export const COLUMNS = [...TERM_NAMES, 'Abitur']
export const EXAM_FORM: Record<ExamForm, string> = { written: 'schriftlich', oral: 'mündlich' }
export const nameOf = (id: string) => (id === W_SEMINAR ? 'W-Seminar' : subject(id).name)
export const same = (a: CellRef | null, b: CellRef) => a?.subject === b.subject && a.col === b.col

const KIND = { zeugnis: 'aus dem Zeugnis', berechnet: 'aus Einzelnoten berechnet', prognose: 'Prognose', leer: 'noch leer' }

function rowsOf(data: StudentData, p: Projection): Row[] {
  const counted = new Set(p.selection?.picks.map((x) => `${x.subject}:${x.term}`))
  const why = new Map(p.selection?.unused.map((x) => [`${x.subject}:${x.term}`, x.reason]))
  const cell = (ref: CellRef, column: string, value: { points: number; kind: ValueKind } | undefined, counts: boolean, extra?: Partial<CellView>): CellView => {
    const kind = value?.kind ?? 'leer'
    const result = value ? `${value.points} Punkte, ${KIND[kind]}, ${counts ? 'zählt' : 'zählt nicht'}` : KIND.leer
    return { ref, column, points: value?.points, kind, counts: !!value && counts, label: `${nameOf(ref.subject)} ${column}: ${result}`, ...extra }
  }
  const courses = data.plan.courses.map((c): Row => {
    const { name, short, field } = subject(c.subject)
    const exam = data.plan.exams.find((e) => e.subject === c.subject)?.form
    return {
      id: c.subject, name, short, field, exam, leistungsfach: c.subject === data.plan.leistungsfach,
      cells: [
        ...TERMS.map((t) => c.terms[t]
          ? cell({ subject: c.subject, col: t }, TERM_NAMES[t], p.values[c.subject]?.[t], counted.has(`${c.subject}:${t}`), { why: why.get(`${c.subject}:${t}`) })
          : null),
        exam ? cell({ subject: c.subject, col: 'exam' }, 'Abitur', p.exams[c.subject], true) : null,
      ],
    }
  })
  const seminar = (t: 0 | 1) => cell({ subject: W_SEMINAR, col: t }, TERM_NAMES[t], p.values[W_SEMINAR]?.[t], true)
  return [...courses, {
    id: W_SEMINAR, name: 'W-Seminar', short: 'W-Sem', field: null, leistungsfach: false,
    cells: [seminar(0), seminar(1), cell({ subject: W_SEMINAR, col: 'paper' }, 'Arbeit', p.seminarPaper ?? undefined, true, { outOf: 30 }), null, null],
  }]
}

function statusOf(p: Projection, checks: Check[]): Status {
  if (p.problems.length) return { kind: 'warnung', reasons: p.problems.map((x) => x.text) }
  if (p.total === null) {
    const names = p.needsEstimate.map(nameOf)
    const list = names.length > 3 ? `${names.slice(0, 3).join(', ')} und ${names.length - 3} weitere` : names.join(', ')
    return { kind: 'offen', text: `Trag für jedes Fach mindestens ein Ergebnis ein. Es fehlen noch: ${list}.` }
  }
  if (!isPassed(p)) return { kind: 'warnung', reasons: checks.filter((c) => !c.ok).map((c) => `${c.label}. Du hast ${c.actual}.`) }
  return { kind: 'ok', text: p.gradeExplanation?.notes?.[0] ?? 'Besser geht es nicht.' }
}

export function derive(data: StudentData) {
  const p = project(data)
  const rows = rowsOf(data, p)
  const checks = [...p.admission, ...p.passing]
  return {
    p, checks, status: statusOf(p, checks), grade: isPassed(p) ? p.grade : null,
    examRows: rows.filter((r) => r.exam), otherRows: rows.filter((r) => !r.exam),
  }
}
