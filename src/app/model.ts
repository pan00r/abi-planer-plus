import {
  isEntered, isPassed, project, subject, TERM_NAMES, TERMS, validateCourses, W_SEMINAR,
  type Check, type ExamForm, type Projection, type StudentData, type Term, type ValueKind,
} from '@/rules'

export type Col = Term | 'exam' | 'paper'
export interface CellRef { subject: string; col: Col }
export type Update = (change: (d: StudentData) => void) => void

/** Everything needed to draw one result. */
export interface CellView {
  ref: CellRef
  points?: number
  outOf?: number
  kind: ValueKind | 'leer'
  /** Empty, but its half-year has started. */
  due: boolean
  /** Why the result is not used. */
  why?: string
  label: string
}
export interface Row {
  id: string
  name: string
  leistungsfach: boolean
  exam?: ExamForm
  /** 12/1, 12/2, 13/1, 13/2, Abitur. Null where the subject has nothing. */
  cells: (CellView | null)[]
}
/** The parts of the Fächer page where a plan is corrected: belegte Fächer or Abiturfächer. */
export type PlanSection = 'courses' | 'exams'
export type Status =
  | { kind: 'ok'; text: string }
  | { kind: 'offen'; text: string }
  /** `target` is where the problem can be fixed. Null if it comes from the results, not from the plan. */
  | { kind: 'warnung'; reasons: string[]; target: PlanSection | null }

export interface Model {
  data: StudentData
  p: Projection
  update: Update
  /** Abiturfächer first, everything else after. */
  examRows: Row[]
  otherRows: Row[]
  /** Index in COLUMNS of the half-year the student is in. */
  now: number
  status: Status
  checks: Check[]
  /** Null while the grade must not be shown. */
  grade: number | null
  selected: CellRef | null
  select: (ref: CellRef | null) => void
  /** Goes to the Fächer page, with this section open. */
  openPlan: (section: PlanSection) => void
}

export const COLUMNS = [...TERM_NAMES, 'Abitur']
export const EXAM_FORM: Record<ExamForm, string> = { written: 'schriftlich', oral: 'mündlich' }
export const nameOf = (id: string) => (id === W_SEMINAR ? 'W-Seminar' : subject(id).name)
export const keyOf = (c: CellRef) => `${c.subject}:${c.col}`
export const same = (a: CellRef | null, b: CellRef) => a?.subject === b.subject && a.col === b.col

const KIND = { zeugnis: 'aus dem Zeugnis', berechnet: 'aus Einzelnoten berechnet', vorlaeufig: 'vorläufig, es fehlen noch Noten', prognose: '', leer: 'noch leer' }

/** The latest column with a result, or the one after it once every report is in. */
function currentColumn(p: Projection): number {
  if (Object.values(p.exams).some(isEntered)) return 4
  const results = (t: Term) => Object.values(p.values).flatMap((v) => v[t] ?? [])
  const last = TERMS.findLast((t) => results(t).some(isEntered))
  if (last === undefined) return 0
  return results(last).every((v) => v.kind === 'zeugnis') ? last + 1 : last
}

function rowsOf(data: StudentData, p: Projection, now: number): Row[] {
  const why = new Map(p.selection?.unused.map((x) => [`${x.subject}:${x.term}`, x.reason]))
  // Assumed values stay in the projection. Here they are simply empty.
  const cell = (ref: CellRef, index: number, column: string, value: { points: number; kind: ValueKind } | undefined | null, extra?: Partial<CellView>): CellView => {
    const shown = value && isEntered(value) ? value : undefined
    const kind = shown?.kind ?? 'leer'
    return {
      ref, points: shown?.points, kind, due: !shown && index <= now,
      label: `${nameOf(ref.subject)} ${column}: ${shown ? `${shown.points} Punkte, ${KIND[kind]}` : KIND.leer}`, ...extra,
    }
  }
  const courses = data.plan.courses.map((c): Row => {
    const { name } = subject(c.subject)
    const exam = data.plan.exams.find((e) => e.subject === c.subject)?.form
    return {
      id: c.subject, name, exam, leistungsfach: c.subject === data.plan.leistungsfach,
      cells: [
        ...TERMS.map((t) => c.terms[t] && !(c.subject === 'sport' && data.plan.sportExempt?.[t])
          ? cell({ subject: c.subject, col: t }, t, TERM_NAMES[t], p.values[c.subject]?.[t], { why: why.get(`${c.subject}:${t}`) })
          : null),
        exam ? cell({ subject: c.subject, col: 'exam' }, 4, 'Abitur', p.exams[c.subject]) : null,
      ],
    }
  })
  const seminar = (t: 0 | 1) => cell({ subject: W_SEMINAR, col: t }, t, TERM_NAMES[t], p.values[W_SEMINAR]?.[t])
  return [...courses, {
    id: W_SEMINAR, name: 'W-Seminar', leistungsfach: false,
    cells: [seminar(0), seminar(1), cell({ subject: W_SEMINAR, col: 'paper' }, 2, 'Arbeit', p.seminarPaper, { outOf: 30 }), null, null],
  }]
}

function statusOf(data: StudentData, p: Projection, checks: Check[]): Status {
  if (p.problems.length) {
    // Results are selected only for a valid plan, so with a selection the problem lies in the points.
    const target = p.selection ? null : validateCourses(data.plan).length ? 'courses' : 'exams'
    return { kind: 'warnung', reasons: p.problems.map((x) => x.text), target }
  }
  if (p.total === null) {
    const names = p.needsEstimate.map(nameOf)
    const list = names.length > 3 ? `${names.slice(0, 3).join(', ')} und ${names.length - 3} weitere` : names.join(', ')
    return { kind: 'offen', text: `Trag für jedes Fach mindestens ein Ergebnis ein. Es fehlen noch: ${list}.` }
  }
  if (!isPassed(p)) return { kind: 'warnung', reasons: checks.filter((c) => !c.ok).map((c) => `${c.label}. Du hast ${c.actual}.`), target: null }
  return { kind: 'ok', text: p.gradeExplanation?.notes?.[0] ?? 'Besser geht es nicht.' }
}

export function derive(data: StudentData) {
  const p = project(data)
  const now = currentColumn(p)
  const rows = rowsOf(data, p, now)
  const checks = [...p.admission, ...p.passing]
  return {
    p, checks, now, status: statusOf(data, p, checks), grade: isPassed(p) ? p.grade : null,
    examRows: rows.filter((r) => r.exam), otherRows: rows.filter((r) => !r.exam),
  }
}
