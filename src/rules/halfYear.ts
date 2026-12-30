import { add, frac, mean, mul, roundHalfUp, show, type Fraction } from './fraction'
import { subject, isAdvanced } from './subjects'
import { TERM_NAMES, type Explanation, type Term } from './types'

export interface SmallGrade {
  points: number
  /** Relative weight, 1 by default, at most two decimals. */
  weight: number
}
export interface HalfYearGrades {
  schulaufgabe?: number
  klein: SmallGrade[]
  /** Leistungsfach Kunst: künstlerisches Projekt. Leistungsfach Musik: praktische Prüfung. */
  projekt?: number
  /** Sport: practical results in the chosen Handlungsfeld. */
  praxis?: SmallGrade[]
  /** Leistungsfach Sport: kleine Leistungsnachweise in Sporttheorie. */
  theorieKlein?: SmallGrade[]
}

export type HalfYearKind = 'standard' | 'kleinOnly' | 'kunstLF' | 'musikLF' | 'sport' | 'sportLF'
export const halfYearKind = (id: string, term: Term, leistungsfach: string): HalfYearKind => {
  if (id === 'w-seminar') return 'kleinOnly'
  if (id === 'sport') return leistungsfach === 'sport' ? 'sportLF' : 'sport'
  if (id === 'kunst' && leistungsfach === 'kunst') return 'kunstLF'
  if (id === 'musik' && leistungsfach === 'musik') return 'musikLF'
  subject(id)
  return term === 3 && !isAdvanced(id, leistungsfach) ? 'kleinOnly' : 'standard'
}

const weighted = (gs: SmallGrade[]): Fraction => {
  const w = gs.map((g) => Math.round(g.weight * 100))
  return frac(gs.reduce((sum, g, i) => sum + g.points * w[i]!, 0), w.reduce((a, b) => a + b, 0))
}
/** H1: normal rounding, but nothing below 1 becomes 1. */
export const roundPoints = (x: Fraction) => (x.n < x.d ? 0 : roundHalfUp(x))

export interface HalfYearResult {
  points: number
  /** False while a required part is missing; the value is then only provisional. */
  complete: boolean
  missing: string[]
  explanation: Explanation
}

/** Returns null when there is no grade at all. */
export function halfYearResult(id: string, term: Term, leistungsfach: string, g: HalfYearGrades): HalfYearResult | null {
  const kind = halfYearKind(id, term, leistungsfach)
  const steps: Explanation['steps'] = []
  const missing: string[] = []
  const notes: string[] = []
  const usable = (gs?: SmallGrade[]) => (gs ?? []).filter((x) => x.weight > 0)

  const single = (label: string, p?: number): Fraction | null => {
    if (p === undefined) return missing.push(label), null
    steps.push({ label, value: String(p) })
    return frac(p)
  }
  const average = (label: string, gs?: SmallGrade[]): Fraction | null => {
    const u = usable(gs)
    if (u.length === 0) return missing.push(label), null
    const value = weighted(u)
    const equal = u.every((x) => x.weight === u[0]!.weight)
    const list = u.map((x) => (equal ? `${x.points}` : `${x.points} (×${String(x.weight).replace('.', ',')})`)).join(' + ')
    steps.push({ label: `${label}: ${list}`, value: show(value) })
    return value
  }
  const combine = (parts: (Fraction | null)[]) => {
    const known = parts.filter((p) => p !== null)
    return known.length ? mean(known) : null
  }

  let exact: Fraction | null
  let formula: string
  const ruleIds: string[] = []
  if (kind === 'kleinOnly') {
    exact = average('Kleine Leistungsnachweise', g.klein)
    formula = 'Durchschnitt der kleinen Leistungsnachweise'
    ruleIds.push(id === 'w-seminar' ? 'H4' : 'H3', 'H2')
  } else if (kind === 'standard') {
    exact = combine([single('Schulaufgabe', g.schulaufgabe), average('Kleine Leistungsnachweise', g.klein)])
    formula = '(Schulaufgabe + Durchschnitt der kleinen) ÷ 2'
    ruleIds.push('H1', 'H2')
  } else if (kind === 'kunstLF' || kind === 'musikLF') {
    const extra = kind === 'kunstLF' ? 'Künstlerisches Projekt' : 'Praktische Prüfung'
    exact = combine([
      single('Schulaufgabe', g.schulaufgabe), single(extra, g.projekt), average('Kleine Leistungsnachweise', g.klein),
    ])
    formula = `(Schulaufgabe + ${extra} + Durchschnitt der kleinen) ÷ 3`
    ruleIds.push(kind === 'kunstLF' ? 'H5' : 'H6', 'H2')
  } else {
    const praxis = average('Praxis', g.praxis)
    const klein = average('Kleine Leistungsnachweise', g.klein)
    const sport = praxis && klein ? mul(add(mul(praxis, frac(2)), klein), frac(1, 3)) : (praxis ?? klein)
    formula = '(2 × Praxis + kleine) ÷ 3'
    ruleIds.push('H7')
    exact = sport
    if (kind === 'sportLF') {
      if (sport) steps.push({ label: 'Fach Sport', value: show(sport) })
      const theorie = combine([
        single('Schulaufgabe Sporttheorie', g.schulaufgabe), average('Kleine Leistungsnachweise Sporttheorie', g.theorieKlein),
      ])
      if (theorie) steps.push({ label: 'Sporttheorie', value: show(theorie) })
      exact = combine([sport, theorie])
      formula = '(Fach Sport + Sporttheorie) ÷ 2'
      ruleIds.push('H8')
    }
  }
  if (!exact) return null
  const points = roundPoints(exact)
  steps.push({ label: 'Ergebnis vor dem Runden', value: show(exact) }, { label: 'Halbjahresleistung', value: `${points} Punkte` })
  if (2 * exact.n % exact.d === 0 && exact.d === 2 && points > 0) {
    notes.push('Die GSO sagt nur „gerundet“. Genau ,5 runden wir auf. Deine Schule entscheidet.')
    ruleIds.push('O1')
  }
  if (points === 0 && exact.n > 0) notes.push('Unter 1 Punkt wird nicht auf 1 aufgerundet.')
  if (missing.length) notes.push(`Vorläufig, es fehlt noch: ${missing.join(', ')}.`)
  return {
    points, complete: missing.length === 0, missing,
    explanation: { title: `${id === 'w-seminar' ? 'W-Seminar' : subject(id).name} ${TERM_NAMES[term]}`, steps, formula, ruleIds, notes },
  }
}

/** H9: max. 30 points, worth two half-year results. */
export function seminarResult(paper: number, talk: number): { points: number; explanation: Explanation } {
  const exact = frac((2 * paper + talk) * 2, 3)
  const points = roundHalfUp(exact)
  return {
    points,
    explanation: {
      title: 'Seminararbeit',
      steps: [
        { label: 'Abgelieferte Arbeit', value: String(paper) }, { label: 'Prüfungsgespräch', value: String(talk) },
        { label: 'Ergebnis vor dem Runden', value: show(exact) }, { label: 'Gesamtleistung', value: `${points} von 30 Punkten` },
      ],
      formula: '(2 × Arbeit + Prüfungsgespräch) × 2/3',
      ruleIds: ['H9'],
    },
  }
}
