import { frac, roundHalfUp, show } from './fraction'
import { isLanguage, isScience, subject } from './subjects'
import { substitution } from './validate'
import { FIELD_NAMES, type Explanation, type Field, type Plan } from './types'

export interface ExamInput {
  /** Written or oral exam. For Musik and Sport as Leistungsfach: the theory part. */
  main: number
  /** Practical part, Musik and Sport as Leistungsfach only. */
  practical?: number
  /** Mündliche Zusatzprüfung, written subjects only. */
  additional?: number
}
export interface Check {
  id: string
  label: string
  ok: boolean
  actual: number
  required: number
  ruleIds: string[]
}

export const hasPracticalPart = (id: string, leistungsfach: string) => id === leistungsfach && (id === 'musik' || id === 'sport')

/** Result on the ×4 scale, 0 to 60. */
export function examResult(id: string, leistungsfach: string, x: ExamInput): { points: number; explanation: Explanation } {
  const steps: Explanation['steps'] = []
  let exact, formula: string, ruleIds: string[]
  if (hasPracticalPart(id, leistungsfach)) {
    const practical = x.practical ?? x.main
    steps.push({ label: 'Theorie', value: `${x.main}` }, { label: 'Praxis', value: `${practical}` })
    if (x.additional === undefined) {
      exact = frac((x.main + practical) * 2)
      formula = '(Theorie + Praxis) × 2'
      ruleIds = ['P9']
    } else {
      exact = frac((x.main + practical) * 4 + x.additional * 4, 3)
      formula = '((Theorie + Praxis) × 4 + Zusatzprüfung × 4) ÷ 3'
      ruleIds = ['P10', 'O2']
    }
  } else {
    steps.push({ label: 'Prüfung', value: `${x.main}` })
    if (x.additional === undefined) {
      exact = frac(x.main * 4)
      formula = 'Punkte × 4'
      ruleIds = ['P7']
    } else {
      exact = frac((2 * x.main + x.additional) * 4, 3)
      formula = '(2 × schriftlich + mündlich) ÷ 3 × 4'
      ruleIds = ['P8']
    }
  }
  if (x.additional !== undefined) steps.push({ label: 'Zusatzprüfung', value: `${x.additional}` })
  if (exact.d !== 1) steps.push({ label: 'Vor dem Runden', value: show(exact) })
  const points = roundHalfUp(exact)
  steps.push({ label: 'Prüfungsergebnis', value: `${points} von 60 Punkten` })
  return { points, explanation: { title: `Prüfung ${subject(id).name}`, steps, formula, ruleIds } }
}

/** § 54 Abs. 1 Nr. 3 to 7. `results` holds the ×4 values. */
export function passingChecks(plan: Plan, results: Record<string, number>): Check[] {
  const ids = plan.exams.map((e) => e.subject)
  const lf = plan.leistungsfach
  const r = (id: string) => results[id] ?? 0
  const values = ids.map(r)
  const strong = ids.filter((id) => r(id) >= 20)
  const core = ['deutsch', 'mathematik', lf]
  const replaced = substitution(plan)
  const pair = replaced === 'deutsch' ? ['mathematik', lf] : replaced === 'mathematik' ? ['deutsch', lf] : ['deutsch', 'mathematik']
  // The third subject may be chosen freely, so take the best one.
  const third = ids.filter((id) => (isLanguage(id) || isScience(id)) && !pair.includes(id)).sort((a, b) => r(b) - r(a))[0]
  const three = third ? [...pair, third] : pair
  const sum = three.reduce((n, id) => n + r(id), 0)
  const weakInThree = three.filter((id) => r(id) < 16).length
  const weakPerField = (['SLK', 'GPR', 'MINT'] as Field[]).map((f) => ({
    f, n: ids.filter((id) => subject(id).field === f && r(id) < 16).length,
  })).sort((a, b) => b.n - a.n)[0]!
  const names = three.map((id) => subject(id).name).join(', ')
  return [
    { id: 'A1', label: 'Jede Prüfung mindestens 4 Punkte (vierfach)', ok: Math.min(...values) >= 4, actual: Math.min(...values), required: 4, ruleIds: ['A1'] },
    { id: 'A2', label: 'Alle Prüfungen zusammen mindestens 100 Punkte', ok: values.reduce((a, b) => a + b, 0) >= 100, actual: values.reduce((a, b) => a + b, 0), required: 100, ruleIds: ['A2'] },
    {
      id: 'A3', label: 'Drei Fächer mit mindestens 20 Punkten, darunter Deutsch, Mathematik oder das Leistungsfach',
      ok: strong.length >= 3 && strong.some((id) => core.includes(id)), actual: strong.length, required: 3, ruleIds: ['A3'],
    },
    { id: 'A4', label: `${names}: zusammen mindestens 40 Punkte`, ok: sum >= 40, actual: sum, required: 40, ruleIds: ['A4'] },
    { id: 'A4b', label: `${names}: höchstens einmal unter 16 Punkten`, ok: weakInThree <= 1, actual: weakInThree, required: 1, ruleIds: ['A4'] },
    {
      id: 'A5', label: `Je Aufgabenfeld höchstens einmal unter 16 Punkten${weakPerField.n > 1 ? ` (${FIELD_NAMES[weakPerField.f]})` : ''}`,
      ok: weakPerField.n <= 1, actual: weakPerField.n, required: 1, ruleIds: lf === 'sport' ? ['A5', 'O4'] : ['A5'],
    },
  ]
}
