import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  examResult, gradeTenths, halfYearResult, isPassed, minPointsFor, passingChecks, project, RULES, select40, seminarResult,
  subject, target, validatePlan, type Course, type ExamForm, type Item, type Plan, type StudentData, type Term,
} from './index'
import { variants } from './requirements'

const c = (id: string, terms = '1111'): Course => ({ subject: id, terms: [...terms].map((x) => x === '1') as Course['terms'] })
const exams = (spec: string) => spec.split(' ').map((x) => {
  const [subject, f] = x.split('/')
  return { subject: subject!, form: (f === 's' ? 'written' : 'oral') as ExamForm }
})
const core = [c('deutsch'), c('mathematik'), c('geschichte'), c('sport')]

/** Einbringungsbeispiel 1 */
const plan1: Plan = {
  leistungsfach: 'englisch',
  courses: [...core, c('englisch'), c('biologie'), c('physik'), c('pug', '1100'), c('geographie'), c('religion-ev'), c('musik'), c('vokalensemble', '1100')],
  exams: exams('deutsch/s mathematik/m englisch/s biologie/m geographie/s'),
}
/** Einbringungsbeispiel 2 */
const plan2: Plan = {
  leistungsfach: 'sport',
  courses: [...core, c('vk-deutsch', '1100'), c('spanisch'), c('latein', '1100'), c('chemie'), c('pug', '1100'), c('wr'), c('ethik'), c('kunst')],
  exams: exams('deutsch/s mathematik/s spanisch/m wr/s sport/m'),
}
const itemsOf = (plan: Plan, f: (id: string, t: Term) => number): Item[] =>
  plan.courses.flatMap((x) => ([0, 1, 2, 3] as Term[]).filter((t) => x.terms[t]).map((term) => ({ subject: x.subject, term, points: f(x.subject, term) })))
const count = (s: { picks: { subject: string }[] }, id: string) => s.picks.filter((p) => p.subject === id).length
const flat = (plan: Plan, points: number): StudentData => ({
  plan, entries: {}, exams: {}, seminar: {},
  expected: Object.fromEntries([...plan.courses.map((x) => x.subject), 'w-seminar'].map((id) => [id, points])),
})

describe('grade (N1)', () => {
  it('matches every row of Anlage 13', () => {
    const upper = [900, 822, 804, 786, 768, 750, 732, 714, 696, 678, 660, 642, 624, 606, 588, 570, 552, 534, 516, 498, 480, 462, 444, 426, 408, 390, 372, 354, 336, 318, 300]
    for (let p = 300; p <= 900; p++) expect(gradeTenths(p)).toBe(10 + upper.findLastIndex((u) => p <= u))
    expect(gradeTenths(299)).toBeNull()
  })
  it('minPointsFor is the exact lower limit', () => {
    for (let t = 10; t <= 40; t++) {
      expect(gradeTenths(minPointsFor(t))).toBe(t)
      if (t < 40) expect(gradeTenths(minPointsFor(t) - 1)).toBe(t + 1)
    }
  })
})

describe('half-year results', () => {
  const k = (...ps: number[]) => ps.map((points) => ({ points, weight: 1 }))
  const r = (id: string, t: Term, lf: string, g: Parameters<typeof halfYearResult>[3]) => halfYearResult(id, t, lf, g)!
  it('H1 rounds .5 up but never up to 1', () => {
    expect(r('chemie', 0, 'englisch', { schulaufgabe: 10, klein: k(11) }).points).toBe(11)
    expect(r('chemie', 0, 'englisch', { schulaufgabe: 10, klein: k(11) }).explanation.ruleIds).toContain('O1')
    expect(r('chemie', 0, 'englisch', { schulaufgabe: 0, klein: k(1) }).points).toBe(0)
    expect(r('chemie', 0, 'englisch', { schulaufgabe: 1, klein: k(1) }).points).toBe(1)
    expect(r('chemie', 0, 'englisch', { schulaufgabe: 9, klein: k(10, 11, 11) }).points).toBe(10)
  })
  it('H2 uses weights', () => expect(r('chemie', 3, 'englisch', { klein: [{ points: 12, weight: 2 }, { points: 6, weight: 1 }] }).points).toBe(10))
  it('H3 ignores the Schulaufgabe in 13/2 at gA only', () => {
    expect(r('chemie', 3, 'englisch', { klein: k(12) }).complete).toBe(true)
    expect(r('chemie', 3, 'chemie', { klein: k(12) }).complete).toBe(false)
    expect(r('deutsch', 3, 'chemie', { schulaufgabe: 6, klein: k(12) }).points).toBe(9)
  })
  it('H5 to H8 special subjects', () => {
    expect(r('kunst', 0, 'kunst', { schulaufgabe: 9, projekt: 12, klein: k(15) }).points).toBe(12)
    expect(r('sport', 0, 'englisch', { praxis: k(12), klein: k(6) }).points).toBe(10)
    expect(r('sport', 0, 'sport', { praxis: k(12), klein: k(6), schulaufgabe: 6, theorieKlein: k(8) }).points).toBe(9)
  })
  it('H9 Seminararbeit', () => {
    expect(seminarResult(15, 15).points).toBe(30)
    expect(seminarResult(10, 11).points).toBe(21)
    expect(seminarResult(8, 9).points).toBe(17)
  })
})

describe('exams', () => {
  it('P7 to P10', () => {
    expect(examResult('deutsch', 'englisch', { main: 9 }).points).toBe(36)
    expect(examResult('deutsch', 'englisch', { main: 9, additional: 10 }).points).toBe(37)
    expect(examResult('musik', 'musik', { main: 9, practical: 12 }).points).toBe(42)
    expect(examResult('musik', 'musik', { main: 9, practical: 12, additional: 5 }).points).toBe(35)
  })
  const checks = (d: number, m: number, e: number, b: number, g: number) =>
    passingChecks(plan1, { deutsch: d, mathematik: m, englisch: e, biologie: b, geographie: g }).filter((x) => !x.ok).map((x) => x.id)
  it('limits of § 54', () => {
    expect(checks(20, 20, 20, 20, 20)).toEqual([])
    expect(checks(20, 20, 20, 20, 19)).toEqual(['A2'])
    expect(checks(3, 40, 40, 40, 40)).toEqual(['A1'])
    expect(checks(12, 12, 40, 40, 40)).toEqual(['A4b'])
    expect(checks(12, 40, 12, 40, 40)).toEqual(['A5'])
    expect(checks(40, 40, 19, 19, 19)).toEqual(['A3'])
  })
})

describe('official examples', () => {
  it('example 1: 37 mandatory, 3 free, one replacement', () => {
    expect(validatePlan(plan1)).toEqual([])
    expect(new Set(variants(plan1).variants.map((v) => v.mandatoryCount))).toEqual(new Set([37]))
    const low: Record<string, number> = { 'physik:0': 4, 'physik:1': 5, 'geschichte:3': 4, 'pug:1': 4, 'religion-ev:1': 4, 'musik:2': 4, 'sport:0': 4, 'sport:3': 4 }
    const s = select40(plan1, itemsOf(plan1, (id, t) => low[`${id}:${t}`] ?? 10), { terms: [10, 10], paper: 20 })!
    expect(s.picks).toHaveLength(36)
    expect(s.option).toMatchObject({ kind: 'ersatz', subject: 'physik', dropped: { term: 1 } })
    expect([count(s, 'physik'), count(s, 'sport'), count(s, 'vokalensemble')]).toEqual([2, 2, 2])
    expect(s.total).toBe(400)
  })
  it('example 2: 41 mandatory, one removed', () => {
    expect(validatePlan(plan2)).toEqual([])
    expect(new Set(variants(plan2).variants.map((v) => v.mandatoryCount))).toEqual(new Set([41]))
    const low: Record<string, number> = { 'vk-deutsch:1': 3, 'geschichte:3': 3, 'pug:0': 3, 'ethik:0': 4, 'ethik:2': 3, 'kunst:1': 3 }
    const s = select40(plan2, itemsOf(plan2, (id, t) => low[`${id}:${t}`] ?? 10), { terms: [10, 10], paper: 20 })!
    expect(s.option).toMatchObject({ kind: 'streichung', subject: 'ethik', dropped: { term: 0 } })
    expect([count(s, 'vk-deutsch'), count(s, 'latein'), count(s, 'ethik'), count(s, 'sport')]).toEqual([1, 2, 2, 4])
    expect(s.picks).toHaveLength(36)
  })
  it('E10: excluded combinations', () => {
    const base = [...core, c('englisch'), c('franzoesisch'), c('biologie'), c('religion-ev'), c('kunst')]
    const social = [c('pug', '1100'), c('geographie')]
    const bad = (courses: Course[], leistungsfach: string, spec: string) =>
      validatePlan({ courses, leistungsfach, exams: exams(spec) }).flatMap((p) => p.ruleIds)
    expect(bad([...base, ...social, c('wr')], 'englisch', 'englisch/s franzoesisch/m mathematik/s geographie/s wr/m')).toEqual(['E10'])
    expect(bad([...base, ...social, c('winf')], 'englisch', 'englisch/s franzoesisch/s mathematik/s winf/m religion-ev/m')).toEqual(['E10'])
    expect(bad([...base, ...social, c('sozarb')], 'sport', 'deutsch/s mathematik/s englisch/m sozarb/m sport/s')).toEqual(['E10'])
    expect(bad([...base, ...social], 'englisch', 'englisch/s franzoesisch/m mathematik/s geographie/s religion-ev/m')).toEqual([])
  })
})

describe('exam choice', () => {
  const nat: Plan = {
    leistungsfach: 'biologie',
    courses: [...core, c('englisch'), c('biologie'), c('chemie'), c('pug'), c('wr', '1100'), c('ethik'), c('kunst')],
    exams: exams('deutsch/s biologie/s chemie/m englisch/s pug/m'),
  }
  const rules = (p: Plan) => validatePlan(p).flatMap((x) => x.ruleIds)
  it('P3 replacing Mathematik needs a language', () => {
    expect(rules(nat)).toEqual([])
    expect(rules({ ...nat, exams: exams('deutsch/s biologie/s chemie/m geschichte/s pug/m') })).toContain('P3')
  })
  it('P4 and P5', () => {
    expect(rules({ ...nat, exams: exams('deutsch/m mathematik/m biologie/s englisch/s pug/s') })).toEqual(['P4'])
    expect(rules({ ...nat, exams: exams('deutsch/s mathematik/s biologie/m kunst/s pug/m') })).toContain('P5')
  })
  it('B2 explains a missing second Wahlpflichtfach', () =>
    expect(rules({ ...nat, courses: nat.courses.filter((x) => x.subject !== 'chemie'), exams: exams('deutsch/s mathematik/s biologie/s englisch/m pug/m') })).toContain('B2'))
})

describe('best 40', () => {
  /** Independent check: tries every subset per subject and combines them over all counts. */
  function exhaustive(plan: Plan, items: Item[], extra: number): number {
    const examIds = new Set(plan.exams.map((e) => e.subject))
    const lang = plan.courses.filter((x) => subject(x.subject).group === 'fs').map((x) => x.subject)
    const sci = plan.courses.filter((x) => subject(x.subject).group === 'nw').map((x) => x.subject)
    const strike = Math.min(...variants(plan).variants.map((v) => v.mandatoryCount)) === 41
    type State = Map<string, number>
    let states: State = new Map([['0,0,0,0', 0]])
    const vkPair = plan.courses.some((x) => x.subject === 'vk-deutsch') ? ['vk-deutsch', 'latein'] : []
    const step = (own: Item[], judge: (chosen: Item[]) => number | null) => {
      const next: State = new Map()
      for (let mask = 0; mask < 1 << own.length; mask++) {
        const chosen = own.filter((_, i) => mask & (1 << i))
        const used = judge(chosen)
        if (used === null) continue
        const l = chosen.filter((i) => lang.includes(i.subject)).length, s = chosen.filter((i) => sci.includes(i.subject)).length
        const pts = chosen.reduce((n, i) => n + i.points, 0)
        for (const [key, value] of states) {
          const [n, a, b, o] = key.split(',').map(Number) as [number, number, number, number]
          if (o + used > 1 || n + chosen.length > 36) continue
          const k = [n + chosen.length, Math.min(4, a + l), Math.min(4, b + s), o + used].join()
          if ((next.get(k) ?? -1) < value + pts) next.set(k, value + pts)
        }
      }
      states = next
    }
    for (const x of plan.courses) {
      const id = x.subject, own = items.filter((i) => i.subject === id), g = subject(id).group
      if (vkPair.includes(id)) continue
      step(own, (ch) => {
        if (examIds.has(id) || g === 'deutsch' || g === 'mathe') return ch.length === 4 ? 0 : null
        if (g === 'zusatz' || g === 'sport') return ch.length <= 3 ? 0 : null
        if (g === 'pug' || g === 'geoWr') {
          if (!x.terms[2]) return ch.length >= 1 ? 0 : null
        }
        return ch.length >= 3 ? 0 : ch.length === 2 ? 1 : null
      })
    }
    if (vkPair.length) step(items.filter((i) => vkPair.includes(i.subject)), (ch) =>
      ch.length >= 3 && ch.some((i) => i.subject === 'vk-deutsch') ? 0 : null)
    let best = -1
    for (const [key, v] of states) {
      const [n, a, b, o] = key.split(',').map(Number)
      if (n === 36 && a === 4 && b === 4 && (!strike || o === 1)) best = Math.max(best, v)
    }
    return best + extra
  }
  it('equals the exhaustive result in 600 random cases', () => {
    let seed = 7
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
    const plans = [plan1, plan2, {
      leistungsfach: 'geschichte',
      courses: [...core, c('englisch'), c('latein'), c('biologie'), c('pug'), c('wr', '1100'), c('ethik'), c('kunst'), c('theater'), c('psychologie', '1100')],
      exams: exams('deutsch/s mathematik/m geschichte/s englisch/s ethik/m'),
    } satisfies Plan]
    for (const plan of plans) {
      expect(validatePlan(plan)).toEqual([])
      for (let n = 0; n < 200; n++) {
        const items = itemsOf(plan, () => 5 + Math.floor(rnd() * 11))
        expect(select40(plan, items, { terms: [9, 9], paper: 18 })!.total).toBe(exhaustive(plan, items, 36))
      }
    }
  }, 60000)
  it('B7: 0 points cost the whole school year', () => {
    const blocked = select40(plan1, itemsOf(plan1, (id, t) => (id === 'physik' && t === 0 ? 0 : 10)), { terms: [10, 10], paper: 20 })!
    expect(blocked.problems.flatMap((p) => p.ruleIds)).toContain('B7')
    const optional = select40(plan1, itemsOf(plan1, (id, t) => (id === 'vokalensemble' && t === 0 ? 0 : 10)), { terms: [10, 10], paper: 20 })!
    expect(optional.problems).toEqual([])
    expect(count(optional, 'vokalensemble')).toBe(0)
  })
})

describe('projection and target', () => {
  it('10 points everywhere', () => {
    const p = project(flat(plan1, 10))
    expect([p.blockI, p.blockII, p.total, p.grade]).toEqual([400, 200, 600, 23])
    expect(isPassed(p)).toBe(true)
  })
  it('5 points pass exactly, 4 do not', () => {
    expect(project(flat(plan1, 5))).toMatchObject({ total: 300, grade: 40 })
    expect(isPassed(project(flat(plan1, 5)))).toBe(true)
    expect(isPassed(project(flat(plan1, 4)))).toBe(false)
  })
  it('asks for an estimate instead of inventing one', () => {
    const d = flat(plan1, 10)
    delete d.expected.physik
    expect(project(d)).toMatchObject({ needsEstimate: ['physik'], grade: null })
  })
  it('a report result beats single grades', () => {
    const d = flat(plan1, 10)
    d.entries.physik = { 0: { report: 13, grades: { schulaufgabe: 2, klein: [] } } }
    expect(project(d).values.physik![0]).toMatchObject({ points: 13, kind: 'zeugnis' })
  })
  it('Z4: seminar paper with 8 points does not count twice', () => {
    const d = flat(plan1, 10)
    d.seminar.forecast = 8
    expect(project(d).selection!.countFivePlus).toBe(38)
    d.seminar.forecast = 9
    expect(project(d).selection!.countFivePlus).toBe(40)
  })
  it('target levels', () => {
    const d = flat(plan1, 10)
    // 2,0 needs 643 points: 11 everywhere gives 660, 10 gives 600. Exams alone: 243 of 300, so 13 each.
    expect(target(d, 20)).toMatchObject({ targetPoints: 643, missing: 43, everywhere: { level: 11 }, examsOnly: { level: 13, pointsNeeded: 243 } })
    expect(target(d, 10)!.examsOnly.level).toBeNull()
  })
  it('the outlook compares the needed level with the average so far', () => {
    const d = flat(plan1, 10)
    for (const x of plan1.courses) d.entries[x.subject] = { 0: { report: 10 }, 1: { report: 10 } }
    expect(target(d, 23)).toMatchObject({ outlook: 'geschafft', average: '10' })
    const seen = Array.from({ length: 13 }, (_, i) => target(d, 22 - i)!)
    for (const r of seen) {
      const { level } = r.everywhere
      expect(r.outlook).toBe(level === null ? 'unmoeglich' : level <= 11 ? 'realistisch' : level <= 13 ? 'ehrgeizig' : 'unrealistisch')
    }
    expect(new Set(seen.map((r) => r.outlook)).size).toBe(4)
  })
  it('a half-year without its Schulaufgabe is provisional and stays open', () => {
    const d = flat(plan1, 10)
    const before = target(d, 20)!.everywhere.openTerms
    d.entries.deutsch = { 0: { grades: { klein: [{ points: 12, weight: 1 }] } } }
    expect(project(d).values.deutsch![0]).toMatchObject({ points: 12, kind: 'vorlaeufig' })
    expect(target(d, 20)!.everywhere.openTerms).toBe(before)
  })
})

it('every rule used in the code is documented in RULES.md', () => {
  const documented = new Set([...readFileSync('RULES.md', 'utf8').matchAll(/^\| ([A-Z]\d+) \|/gm)].map((m) => m[1]!))
  expect(new Set(Object.keys(RULES))).toEqual(documented)
  for (const f of readdirSync('src/rules').filter((x) => !x.includes('test')))
    for (const m of readFileSync(`src/rules/${f}`, 'utf8').matchAll(/'([BHEPZANO]\d+)'/g)) expect(documented).toContain(m[1])
})
