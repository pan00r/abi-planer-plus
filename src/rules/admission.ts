import type { Check } from './exams'
import type { Selection, SeminarPoints } from './select40'
import { subject } from './subjects'
import type { Item, Plan } from './types'

export function weeklyHours(plan: Plan, items: Item[]): number {
  const zero = new Set(items.filter((i) => i.points === 0).map((i) => `${i.subject}:${i.term >> 1}`))
  let hours = 6 // W-Seminar 12/1 to 13/1
  for (const c of plan.courses) c.terms.forEach((on, t) => {
    if (!on || zero.has(`${c.subject}:${t >> 1}`)) return
    if (c.subject === 'sport' && plan.sportExempt?.[t]) return
    hours += subject(c.subject).hours + (c.subject === plan.leistungsfach ? 2 : 0)
  })
  return hours
}

/** § 44 Abs. 2 */
export function admissionChecks(
  plan: Plan, items: Item[], selection: Selection, seminar: SeminarPoints, parts?: { paper: number; talk: number },
): Check[] {
  const sum = (ids: string[]) => items.filter((i) => ids.includes(i.subject)).reduce((n, i) => n + i.points, 0)
  const core = sum(['deutsch', 'mathematik', plan.leistungsfach])
  const five = sum(plan.exams.map((e) => e.subject))
  const lowest = Math.min(...selection.picks.map((p) => p.points), ...seminar.terms)
  const hours = weeklyHours(plan, items)
  const minHours = selection.variant.usesVertiefungskurs ? 124 : 126
  const exempt = plan.sportExempt?.some(Boolean) ?? false
  const seminarLow = parts ? Math.min(parts.paper, parts.talk) : Math.min(seminar.paper, 1)
  return [
    { id: 'Z3', label: '40 Halbjahresleistungen, zusammen mindestens 200 Punkte', ok: selection.total >= 200, actual: selection.total, required: 200, ruleIds: ['Z3'] },
    { id: 'Z4', label: 'Mindestens 32 davon mit 5 oder mehr Punkten', ok: selection.countFivePlus >= 32, actual: selection.countFivePlus, required: 32, ruleIds: ['Z4'] },
    { id: 'Z1', label: 'Deutsch, Mathematik und Leistungsfach: mindestens 48 Punkte', ok: core >= 48, actual: core, required: 48, ruleIds: ['Z1'] },
    { id: 'Z2', label: 'Die fünf Abiturfächer: mindestens 100 Punkte', ok: five >= 100, actual: five, required: 100, ruleIds: ['Z2'] },
    { id: 'Z5', label: 'Jedes eingebrachte Ergebnis hat mindestens 1 Punkt', ok: lowest >= 1, actual: lowest, required: 1, ruleIds: ['Z5', 'B7'] },
    { id: 'Z6', label: 'Seminararbeit und Prüfungsgespräch sind nicht mit 0 Punkten bewertet', ok: seminarLow >= 1, actual: seminarLow, required: 1, ruleIds: ['Z6'] },
    { id: 'B6', label: `Mindestens ${minHours} Halbjahreswochenstunden`, ok: hours >= minHours || exempt, actual: hours, required: minHours, ruleIds: exempt ? ['B6', 'B8', 'O3'] : ['B6'] },
  ]
}
