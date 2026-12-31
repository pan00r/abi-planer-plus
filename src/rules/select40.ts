import { variants, type Variant } from './requirements'
import { subject } from './subjects'
import { itemKey, type Item, type Plan, type Problem } from './types'

export interface Pick extends Item {
  reason: 'pflicht' | 'abitur' | 'frei' | 'ersatz'
  ruleIds: string[]
}
export interface Selection {
  picks: Pick[]
  /** Results that are not used, with the reason. */
  unused: (Item & { reason: string })[]
  option: null | { kind: 'ersatz' | 'streichung'; subject: string; dropped: Item | null; replacement: Item | null }
  mandatoryCount: number
  /** Points in Block I, including W-Seminar and Seminararbeit. */
  total: number
  /** Results with 5+ points out of 40 (Z4). */
  countFivePlus: number
  problems: Problem[]
  variant: Variant
}
export interface SeminarPoints {
  terms: [number, number]
  /** 0 to 30 */
  paper: number
}

const freeCap = (id: string, examIds: Set<string>) => {
  if (examIds.has(id)) return 4
  const { group } = subject(id)
  return group === 'sport' || group === 'zusatz' ? 3 : 4
}

/** Picks the best valid 40 results, or returns null when the combination itself is invalid. */
export function select40(plan: Plan, items: Item[], seminar: SeminarPoints, readings = variants(plan).variants): Selection | null {
  const examIds = new Set(plan.exams.map((e) => e.subject))
  const order = new Map(plan.courses.map((c, i) => [c.subject, i]))
  const sorted = [...items].sort((a, b) =>
    b.points - a.points || (order.get(a.subject) ?? 0) - (order.get(b.subject) ?? 0) || a.term - b.term)
  // B7: 0 points cancel the subject for that school year.
  const lostYears = new Set(items.filter((i) => i.points === 0).map((i) => `${i.subject}:${i.term >> 1}`))
  const lost = (i: Item) => lostYears.has(`${i.subject}:${i.term >> 1}`)
  const usable = sorted.filter((i) => !lost(i))
  const seminarTotal = seminar.terms[0] + seminar.terms[1] + seminar.paper
  const seminarFive = seminar.terms.filter((p) => p >= 5).length + (seminar.paper >= 9 ? 2 : 0)

  let best: { selection: Selection; score: number[] } | null = null
  for (const v of readings) {
    const options: (string | null)[] = v.mandatoryCount === 41 ? v.optionSubjects : v.mandatoryCount <= 40 ? [null, ...v.optionSubjects] : []
    for (const option of options) {
      const problems: Problem[] = []
      const picks: Pick[] = []
      const taken = new Set<string>()
      const count = new Map<string, number>()
      const take = (i: Item, reason: Pick['reason'], ruleIds: string[]) => {
        picks.push({ ...i, reason, ruleIds })
        taken.add(itemKey(i))
        count.set(i.subject, (count.get(i.subject) ?? 0) + 1)
      }
      let shortfall = 0
      for (const r of v.requirements) {
        const min = r.min - (r.subject === option ? 1 : 0)
        const chosen = usable.filter((i) => i.subject === r.subject && r.from.includes(i.term)).slice(0, min)
        chosen.forEach((i) => take(i, r.reason, r.ruleIds))
        shortfall += min - chosen.length
      }
      for (const [id, terms] of v.compulsory)
        if (items.some((i) => i.subject === id && terms.includes(i.term) && i.points === 0)) {
          shortfall += 1
          problems.push({
            text: `0 Punkte in ${subject(id).name}: Das Fach gilt für das ganze Schuljahr als nicht belegt. Damit ist die Zulassung zum Abitur nicht möglich. Sprich mit deiner Oberstufenkoordination.`,
            ruleIds: ['B7'],
          })
        }
      const free: Pick[] = []
      for (const i of usable) {
        if (picks.length >= 36) break
        if (taken.has(itemKey(i)) || (count.get(i.subject) ?? 0) >= freeCap(i.subject, examIds)) continue
        take(i, 'frei', ['E8'])
        free.push(picks.at(-1)!)
      }
      shortfall = Math.max(shortfall, 36 - picks.length)
      if (shortfall && !problems.length) problems.push({ text: 'Es gibt nicht genug Ergebnisse, die du einbringen kannst.', ruleIds: ['E1'] })

      let applied: Selection['option'] = null
      if (option) {
        const from = v.requirements.find((r) => r.subject === option)!.from
        const dropped = usable.find((i) => i.subject === option && from.includes(i.term) && !taken.has(itemKey(i))) ?? null
        if (v.mandatoryCount === 41) applied = { kind: 'streichung', subject: option, dropped, replacement: null }
        else {
          const replacement = free.filter((i) => i.subject !== option).at(-1) ?? null
          if (replacement) Object.assign(replacement, { reason: 'ersatz', ruleIds: ['E9'] })
          applied = { kind: 'ersatz', subject: option, dropped, replacement }
        }
      }
      const total = picks.reduce((n, i) => n + i.points, 0) + seminarTotal
      const countFivePlus = picks.filter((i) => i.points >= 5).length + seminarFive
      const admissible = countFivePlus >= 32 && total >= 200 ? 1 : 0
      const score = [-shortfall, admissible, total, option ? 0 : 1]
      const diff = best ? score.map((x, k) => x - best!.score[k]!).find((x) => x !== 0) ?? 0 : 1
      if (diff <= 0) continue
      const unused = sorted.filter((i) => !taken.has(itemKey(i))).map((i) => ({
        ...i,
        reason: i.points === 0 ? 'Mit 0 Punkten nicht einbringbar.'
          : lost(i) ? 'Verfällt, weil das andere Halbjahr des Schuljahres 0 Punkte hat.'
          : applied?.dropped && itemKey(applied.dropped) === itemKey(i)
            ? (applied.kind === 'streichung' ? 'Mit der Optionsregel gestrichen.' : 'Mit der Optionsregel ersetzt.')
          : (count.get(i.subject) ?? 0) >= freeCap(i.subject, examIds) ? `Aus ${subject(i.subject).name} zählen höchstens 3 Ergebnisse.`
          : 'Andere freie Ergebnisse sind mindestens genauso gut.',
      }))
      best = {
        score,
        selection: { picks, unused, option: applied, mandatoryCount: v.mandatoryCount, total, countFivePlus, problems, variant: v },
      }
    }
  }
  return best?.selection ?? null
}
