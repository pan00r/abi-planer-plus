import { admissionChecks } from './admission'
import { examResult, passingChecks, type Check, type ExamInput } from './exams'
import { frac, mean, show } from './fraction'
import { explainGrade, gradeTenths } from './grade'
import { halfYearResult, roundPoints, seminarResult, type HalfYearGrades } from './halfYear'
import { variants } from './requirements'
import { select40, type Selection, type SeminarPoints } from './select40'
import { subject } from './subjects'
import { TERMS, TERM_NAMES, type Explanation, type Item, type Plan, type Problem, type Term } from './types'
import { validatePlan } from './validate'

/**
 * zeugnis: from the report. berechnet: from single grades. vorlaeufig: from single grades, a required part is missing.
 * prognose: assumed from the average so far. The pages never show it as a result.
 */
export type ValueKind = 'zeugnis' | 'berechnet' | 'vorlaeufig' | 'prognose'
/** The student entered something for it. */
export const isEntered = (v?: { kind: ValueKind } | null) => v != null && v.kind !== 'prognose'
/** It can still change. */
export const isOpen = (v: { kind: ValueKind }) => v.kind === 'prognose' || v.kind === 'vorlaeufig'
export interface TermEntry {
  report?: number
  grades?: HalfYearGrades
  forecast?: number
}
export interface StudentData {
  plan: Plan
  entries: Record<string, Partial<Record<Term, TermEntry>>>
  /** Expected points for subjects that have no grade yet. */
  expected: Record<string, number>
  seminar: { paper?: number; talk?: number; forecast?: number }
  exams: Record<string, { result?: ExamInput; forecast?: number }>
}
export interface Value {
  points: number
  kind: ValueKind
  explanation: Explanation
}
export interface ExamValue extends Value {
  /** ×4 scale */
  result: number
}
export interface Projection {
  problems: Problem[]
  /** Subjects that still need a first estimate. */
  needsEstimate: string[]
  values: Record<string, Partial<Record<Term, Value>>>
  seminarPaper: Value | null
  selection: Selection | null
  exams: Record<string, ExamValue>
  blockI: number | null
  blockII: number | null
  total: number | null
  /** Grade in tenths. Null while incomplete or below 300 points. */
  grade: number | null
  gradeExplanation: Explanation | null
  admission: Check[]
  passing: Check[]
}
export const W_SEMINAR = 'w-seminar'

const nameOf = (id: string) => (id === W_SEMINAR ? 'W-Seminar' : subject(id).name)
const direct = (title: string, points: number, label: string): Explanation => ({
  title, steps: [{ label, value: `${points} Punkte` }], formula: 'Direkt eingetragen', ruleIds: [],
})

function termValues(data: StudentData, id: string, terms: Term[]): Partial<Record<Term, Value>> {
  const out: Partial<Record<Term, Value>> = {}
  const known: { term: Term; points: number }[] = []
  const lf = data.plan.leistungsfach
  for (const t of terms) {
    const e = data.entries[id]?.[t]
    if (e?.report !== undefined) {
      out[t] = { points: e.report, kind: 'zeugnis', explanation: direct(`${nameOf(id)} ${TERM_NAMES[t]}`, e.report, 'Aus deinem Zeugnis') }
    } else if (e?.grades) {
      const r = halfYearResult(id, t, lf, e.grades)
      if (r) out[t] = { points: r.points, kind: r.complete ? 'berechnet' : 'vorlaeufig', explanation: r.explanation }
    }
    if (out[t]) known.push({ term: t, points: out[t]!.points })
    // A manual forecast replaces a provisional value, never a final one.
    if (e?.forecast !== undefined && (!out[t] || isOpen(out[t]!)))
      out[t] = { points: e.forecast, kind: 'prognose', explanation: direct(`${nameOf(id)} ${TERM_NAMES[t]}`, e.forecast, 'Deine Prognose') }
  }
  for (const t of terms) {
    if (out[t]) continue
    const title = `${nameOf(id)} ${TERM_NAMES[t]}`
    if (known.length) {
      const avg = mean(known.map((k) => frac(k.points)))
      const points = roundPoints(avg)
      out[t] = {
        points, kind: 'prognose',
        explanation: {
          title, formula: 'Durchschnitt deiner bisherigen Halbjahre in diesem Fach, gerundet', ruleIds: [],
          steps: [
            ...known.map((k) => ({ label: TERM_NAMES[k.term], value: `${k.points}` })),
            { label: 'Durchschnitt', value: show(avg) }, { label: 'Prognose', value: `${points} Punkte` },
          ],
          notes: ['Das ist keine Note, sondern eine Annahme. Du kannst sie ändern.'],
        },
      }
    } else if (data.expected[id] !== undefined)
      out[t] = { points: data.expected[id]!, kind: 'prognose', explanation: direct(title, data.expected[id]!, 'Deine Erwartung für das Fach') }
  }
  return out
}

export function project(data: StudentData): Projection {
  const { plan } = data
  const values: Projection['values'] = {}
  const needsEstimate: string[] = []
  const items: Item[] = []
  for (const c of plan.courses) {
    const terms = TERMS.filter((t) => c.terms[t] && !(c.subject === 'sport' && plan.sportExempt?.[t]))
    const v = (values[c.subject] = termValues(data, c.subject, terms))
    if (terms.some((t) => !v[t])) needsEstimate.push(c.subject)
    for (const t of terms) if (v[t]) items.push({ subject: c.subject, term: t, points: v[t]!.points })
  }
  const w = (values[W_SEMINAR] = termValues(data, W_SEMINAR, [0, 1]))
  if (!w[0] || !w[1]) needsEstimate.push(W_SEMINAR)

  const { paper, talk, forecast } = data.seminar
  let seminarPaper: Value | null = null
  if (paper !== undefined && talk !== undefined) {
    const r = seminarResult(paper, talk)
    seminarPaper = { points: r.points, kind: 'berechnet', explanation: r.explanation }
  } else if (forecast !== undefined) {
    seminarPaper = { points: forecast, kind: 'prognose', explanation: direct('Seminararbeit', forecast, 'Deine Prognose, von 30') }
  } else if (w[0] && w[1]) {
    const points = w[0].points + w[1].points
    seminarPaper = {
      points, kind: 'prognose',
      explanation: {
        title: 'Seminararbeit', formula: '12/1 + 12/2 im W-Seminar', ruleIds: ['H9'],
        steps: [{ label: 'W-Seminar 12/1', value: `${w[0].points}` }, { label: 'W-Seminar 12/2', value: `${w[1].points}` }, { label: 'Prognose', value: `${points} von 30 Punkten` }],
        notes: ['Das ist eine Annahme: Die Arbeit läuft so wie das Seminar. Du kannst sie ändern.'],
      },
    }
  }

  const exams: Projection['exams'] = {}
  for (const { subject: id } of plan.exams) {
    const x = data.exams[id]
    const make = (points: number, kind: ValueKind, input: ExamInput, extra?: Explanation) => {
      const r = examResult(id, plan.leistungsfach, input)
      exams[id] = {
        points, kind, result: r.points,
        explanation: extra ? { ...r.explanation, steps: [...extra.steps, ...r.explanation.steps], notes: extra.notes } : r.explanation,
      }
    }
    if (x?.result) make(x.result.main, 'zeugnis', x.result)
    else if (x?.forecast !== undefined) make(x.forecast, 'prognose', { main: x.forecast })
    else {
      const vs = TERMS.map((t) => values[id]?.[t]?.points).filter((p) => p !== undefined)
      if (vs.length < 4) continue
      const avg = mean(vs.map((p) => frac(p)))
      const points = roundPoints(avg)
      make(points, 'prognose', { main: points }, {
        title: '', formula: '', ruleIds: [],
        steps: [{ label: `Deine Halbjahre: ${vs.join(' + ')}`, value: `Ø ${show(avg)}` }],
        notes: ['Annahme: Die Prüfung läuft so wie deine Halbjahre. Du kannst sie ändern.'],
      })
    }
  }

  const programme = variants(plan)
  const problems = validatePlan(plan, programme)
  const empty: Projection = {
    problems, needsEstimate, values, seminarPaper, selection: null, exams, blockI: null, blockII: null,
    total: null, grade: null, gradeExplanation: null, admission: [], passing: [],
  }
  if (problems.length || needsEstimate.length || !seminarPaper) return empty

  const seminar: SeminarPoints = { terms: [w[0]!.points, w[1]!.points], paper: seminarPaper.points }
  const selection = select40(plan, items, seminar, programme.variants)
  if (!selection) return empty
  const results = Object.fromEntries(Object.entries(exams).map(([id, e]) => [id, e.result]))
  const blockI = selection.total
  const blockII = Object.values(results).reduce((a, b) => a + b, 0)
  const total = blockI + blockII
  const parts = paper !== undefined && talk !== undefined ? { paper, talk } : undefined
  return {
    ...empty, problems: selection.problems, selection, blockI, blockII, total,
    grade: gradeTenths(total), gradeExplanation: explainGrade(blockI, blockII),
    admission: admissionChecks(plan, items, selection, seminar, parts),
    passing: [
      ...passingChecks(plan, results),
      { id: 'A6', label: 'Insgesamt mindestens 300 Punkte', ok: total >= 300, actual: total, required: 300, ruleIds: ['A6'] },
    ],
  }
}
export const isPassed = (p: Projection) =>
  p.grade !== null && p.problems.length === 0 && [...p.admission, ...p.passing].every((c) => c.ok)
