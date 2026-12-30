import { minPointsFor } from './grade'
import { isPassed, project, W_SEMINAR, type Projection, type StudentData } from './project'
import { TERMS, type Term } from './types'

export interface TargetResult {
  targetPoints: number
  /** Points between the current projection and the target. 0 when reached. */
  missing: number
  /** Lowest whole-point level that is enough in everything still open. Null: not possible any more. */
  everywhere: { level: number | null; openTerms: number; openExams: number }
  /** With the half-year forecasts kept as they are. */
  examsOnly: { level: number | null; pointsNeeded: number; openExams: number }
}

/** A copy in which every open value is `level`. */
function withLevel(data: StudentData, p: Projection, level: number, includeTerms: boolean): StudentData {
  const next: StudentData = structuredClone(data)
  for (const { subject } of data.plan.exams)
    if (!data.exams[subject]?.result) next.exams[subject] = { forecast: level }
  if (!includeTerms) return next
  for (const [id, terms] of Object.entries(p.values)) for (const t of TERMS) {
    if (terms[t]?.kind !== 'prognose') continue
    const entry = ((next.entries[id] ??= {})[t as Term] ??= {})
    entry.forecast = level
  }
  if (p.seminarPaper?.kind === 'prognose') next.seminar = { ...next.seminar, forecast: level * 2 }
  return next
}

export function target(data: StudentData, tenths: number): TargetResult | null {
  const p = project(data)
  if (p.total === null || p.blockI === null) return null
  const targetPoints = minPointsFor(tenths)
  const openExams = data.plan.exams.filter((e) => !data.exams[e.subject]?.result).length
  const openTerms = Object.values(p.values).flatMap((v) => Object.values(v)).filter((v) => v!.kind === 'prognose').length
  const reached = (q: Projection) => isPassed(q) && q.total! >= targetPoints
  const lowest = (includeTerms: boolean) => {
    for (let level = 0; level <= 15; level++) if (reached(project(withLevel(data, p, level, includeTerms)))) return level
    return null
  }
  const fixedExams = data.plan.exams.filter((e) => data.exams[e.subject]?.result).reduce((n, e) => n + p.exams[e.subject]!.result, 0)
  return {
    targetPoints,
    missing: Math.max(0, targetPoints - p.total),
    everywhere: { level: lowest(true), openTerms, openExams },
    examsOnly: { level: lowest(false), pointsNeeded: Math.max(0, targetPoints - p.blockI - fixedExams), openExams },
  }
}
export { W_SEMINAR }
