import { frac, mean, show, type Fraction } from './fraction'
import { minPointsFor } from './grade'
import { isEntered, isOpen, isPassed, project, W_SEMINAR, type Projection, type StudentData } from './project'
import { TERMS, type Explanation, type Term } from './types'

/** How likely the target is, measured against the results so far. An estimate of this app, not a GSO rule. */
export type Outlook = 'geschafft' | 'realistisch' | 'ehrgeizig' | 'unrealistisch' | 'unmoeglich'

export interface TargetResult {
  targetPoints: number
  /** Points between the current projection and the target. 0 when reached. */
  missing: number
  /** Lowest whole-point level that is enough in everything still open. Null: not possible any more. */
  everywhere: { level: number | null; openTerms: number; openExams: number }
  /** With the half-year forecasts kept as they are. */
  examsOnly: { level: number | null; pointsNeeded: number; openExams: number }
  outlook: Outlook
  /** Average of the half-year results entered so far. Null without any. */
  average: string | null
  explanation: Explanation
}

/** Points above the average so far that still count as realistic, then as ambitious. */
const REALISTIC = 1
const AMBITIOUS = 3

function outlookOf(reached: boolean, level: number | null, average: Fraction | null): Outlook {
  if (reached) return 'geschafft'
  if (level === null) return 'unmoeglich'
  if (!average) return 'ehrgeizig'
  const within = (gap: number) => (level - gap) * average.d <= average.n
  return within(REALISTIC) ? 'realistisch' : within(AMBITIOUS) ? 'ehrgeizig' : 'unrealistisch'
}

/** A copy in which every open value is `level`. */
function withLevel(data: StudentData, p: Projection, level: number, includeTerms: boolean): StudentData {
  const next: StudentData = structuredClone(data)
  for (const { subject } of data.plan.exams)
    if (!data.exams[subject]?.result) next.exams[subject] = { forecast: level }
  if (!includeTerms) return next
  for (const [id, terms] of Object.entries(p.values)) for (const t of TERMS) {
    const value = terms[t]
    if (!value || !isOpen(value)) continue
    const entry = ((next.entries[id] ??= {})[t as Term] ??= {})
    entry.forecast = level
  }
  if (p.seminarPaper && isOpen(p.seminarPaper)) next.seminar = { ...next.seminar, forecast: level * 2 }
  return next
}

export function target(data: StudentData, tenths: number): TargetResult | null {
  const p = project(data)
  if (p.total === null || p.blockI === null) return null
  const targetPoints = minPointsFor(tenths)
  const openExams = data.plan.exams.filter((e) => !data.exams[e.subject]?.result).length
  const terms = Object.values(p.values).flatMap((v) => Object.values(v))
  const openTerms = terms.filter(isOpen).length
  const entered = terms.filter(isEntered)
  const average = entered.length ? mean(entered.map((v) => frac(v.points))) : null
  const reached = (q: Projection) => isPassed(q) && q.total! >= targetPoints
  const lowest = (includeTerms: boolean) => {
    for (let level = 0; level <= 15; level++) if (reached(project(withLevel(data, p, level, includeTerms)))) return level
    return null
  }
  const fixedExams = data.plan.exams.filter((e) => data.exams[e.subject]?.result).reduce((n, e) => n + p.exams[e.subject]!.result, 0)
  const level = lowest(true)
  return {
    targetPoints,
    outlook: outlookOf(reached(p), level, average),
    average: average && show(average),
    explanation: {
      title: 'Einschätzung', ruleIds: [],
      steps: [
        { label: `Dein Schnitt aus ${entered.length} Halbjahresergebnissen`, value: average ? show(average) : 'noch keiner' },
        { label: 'Nötig in allem, was noch offen ist', value: level === null ? 'nicht mehr möglich' : `${level} Punkte` },
        { label: 'Gesamtpunktzahl, wenn es so weitergeht', value: `${p.total} von 900` },
        { label: 'Gesamtpunktzahl für dein Ziel', value: `${targetPoints} von 900` },
      ],
      formula: `Bis ${REALISTIC} Punkt über deinem Schnitt ist realistisch, bis ${AMBITIOUS} Punkte darüber ehrgeizig`,
      notes: ['Das ist eine Einschätzung der App, keine Regel der GSO. Offene Ergebnisse rechnen wir mit deinem bisherigen Schnitt im jeweiligen Fach.'],
    },
    missing: Math.max(0, targetPoints - p.total),
    everywhere: { level, openTerms, openExams },
    examsOnly: { level: lowest(false), pointsNeeded: Math.max(0, targetPoints - p.blockI - fixedExams), openExams },
  }
}
export { W_SEMINAR }
