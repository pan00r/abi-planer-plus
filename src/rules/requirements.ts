import { isLanguage, isScience, subject, type Group } from './subjects'
import { TERMS, type Course, type Plan, type Problem, type Term } from './types'

export interface Requirement {
  subject: string
  min: number
  /** Half-years that can fulfil this requirement. */
  from: Term[]
  reason: 'pflicht' | 'abitur'
  ruleIds: string[]
}
/**
 * One valid reading of the course programme. If a student takes more than required (for example two
 * languages and two sciences), several readings exist and the best one is used.
 */
export interface Variant {
  requirements: Requirement[]
  /** Subjects in which the Optionsregel may be used. */
  optionSubjects: string[]
  /** Half-years that must be taken and must not end with 0 points. */
  compulsory: Map<string, Term[]>
  usesVertiefungskurs: boolean
  /** Mandatory results including W-Seminar and Seminararbeit. */
  mandatoryCount: number
}

const Q12: Term[] = [0, 1]
const ALL: Term[] = [...TERMS]
const has = (c: Course, terms: Term[]) => terms.every((t) => c.terms[t])

export function variants(plan: Plan): { variants: Variant[]; problems: Problem[] } {
  const problems: Problem[] = []
  const inGroup = (...g: Group[]) => plan.courses.filter((c) => g.includes(subject(c.subject).group))
  const full = (...g: Group[]) => inGroup(...g).filter((c) => has(c, ALL)).map((c) => c.subject)
  const inQ12 = (...g: Group[]) => inGroup(...g).filter((c) => has(c, Q12)).map((c) => c.subject)
  const need = (ok: boolean, text: string, ...ruleIds: string[]) => { if (!ok) problems.push({ text, ruleIds }) }

  const examSet = new Set(plan.exams.map((e) => e.subject))
  const religion = full('religion'), art = full('kunstMusik'), fs = full('fs'), nw = full('nw')
  const pug = inQ12('pug'), geoWr = inQ12('geoWr')

  need(full('deutsch').length > 0, 'Deutsch muss in allen vier Halbjahren belegt sein.', 'B1')
  need(full('mathe').length > 0, 'Mathematik muss in allen vier Halbjahren belegt sein.', 'B1')
  need(full('geschichte').length > 0, 'Geschichte muss in allen vier Halbjahren belegt sein.', 'B1')
  need(religion.length > 0, 'Religionslehre oder Ethik muss in allen vier Halbjahren belegt sein.', 'B1')
  need(art.length > 0, 'Kunst oder Musik muss in allen vier Halbjahren belegt sein.', 'B1')
  need(fs.length > 0, 'Du brauchst eine fortgeführte Fremdsprache in allen vier Halbjahren.', 'B1')
  need(nw.length > 0, 'Du brauchst Biologie, Chemie oder Physik in allen vier Halbjahren.', 'B1')
  need(pug.length > 0, 'Politik und Gesellschaft ist in der 12. Klasse Pflicht.', 'B4')
  need(geoWr.length > 0, 'In der 12. Klasse ist Geographie oder Wirtschaft und Recht Pflicht.', 'B4')
  need(
    [...full('pug'), ...full('geoWr')].length > 0,
    'Eines der Fächer Politik und Gesellschaft, Geographie oder Wirtschaft und Recht muss in der 13. Klasse weiterlaufen.', 'B4',
  )
  const sport = plan.courses.find((c) => c.subject === 'sport')
  need(
    TERMS.every((t) => sport?.terms[t] || plan.sportExempt?.[t]),
    'Sport muss in allen vier Halbjahren belegt sein, außer du bist befreit.', 'B1', 'B8',
  )

  // The second Wahlpflichtfach: four half-years, or grade 12 plus the matching Vertiefungskurs.
  type Second = { id: string; vk?: string }
  const seconds: Second[] = full('fs', 'fsSpaet', 'nw', 'inf', 'infSpaet').map((id) => ({ id }))
  const dropped = (...g: Group[]) =>
    inGroup(...g).filter((c) => has(c, Q12) && !has(c, ALL)).map((c) => c.subject)
  if (inQ12('vkDeutsch').length) seconds.push(...dropped('fs').map((id) => ({ id, vk: 'vk-deutsch' })))
  if (inQ12('vkMathe').length) seconds.push(...dropped('nw', 'inf', 'infSpaet').map((id) => ({ id, vk: 'vk-mathematik' })))

  const result: Variant[] = []
  const variant = (
    fs1: string, nw1: string, second: Second, rel: string, ku: string, gw: string, continued: string,
    vkForced: { vk: Term[]; other: Term[] } | null,
  ): Variant => {
    const reqs = new Map<string, Requirement>()
    const put = (id: string, min: number, from: Term[], ...ruleIds: string[]) =>
      reqs.set(id, { subject: id, min, from, reason: 'pflicht', ruleIds })
    const languages = [fs1, second.id].filter(isLanguage)
    const sciences = [nw1, second.id].filter(isScience)
    put('deutsch', 4, ALL, 'E2')
    put('mathematik', 4, ALL, 'E2')
    put(fs1, languages.length === 1 ? 4 : 3, ALL, languages.length === 1 ? 'E4' : 'E3')
    put(nw1, sciences.length === 1 ? 4 : 3, ALL, sciences.length === 1 ? 'E4' : 'E3')
    if (vkForced) {
      put(second.vk!, vkForced.vk.length, vkForced.vk, 'E6')
      put(second.id, vkForced.other.length, vkForced.other, 'E6')
    } else put(second.id, 3, ALL, 'E3')
    put('geschichte', 3, ALL, 'E3')
    put(rel, 3, ALL, 'E3')
    put(ku, 3, ALL, 'E3')
    for (const id of ['pug', gw]) put(id, id === continued ? 3 : 1, id === continued ? ALL : Q12, 'E5')

    const compulsory = new Map([...reqs.values()].map((r) => [r.subject, r.from] as const))
    if (vkForced) for (const id of [second.vk!, second.id]) compulsory.set(id, Q12)
    compulsory.set('sport', ALL.filter((t) => !plan.sportExempt?.[t]))

    for (const id of examSet) reqs.set(id, { subject: id, min: 4, from: ALL, reason: 'abitur', ruleIds: ['E2'] })
    const sum = (test: (id: string) => boolean) =>
      [...reqs.values()].filter((r) => compulsory.has(r.subject) && test(r.subject)).reduce((n, r) => n + r.min, 0)
    const optionSubjects = [...reqs.values()]
      .filter((r) => r.min === 3 && r.reason === 'pflicht' && compulsory.get(r.subject)?.length === 4)
      .map((r) => r.subject)
      .filter((id) => !(isLanguage(id) && sum(isLanguage) <= 4) && !(isScience(id) && sum(isScience) <= 4))
    const requirements = [...reqs.values()]
    return {
      requirements, optionSubjects, compulsory, usesVertiefungskurs: !!vkForced,
      mandatoryCount: requirements.reduce((n, r) => n + r.min, 0) + 4,
    }
  }

  let secondFound = false
  for (const fs1 of fs) for (const nw1 of nw) for (const second of seconds) {
    if (second.id === fs1 || second.id === nw1) continue
    secondFound = true
    const splits = second.vk
      ? [
          { vk: [0, 1] as Term[], other: [0] as Term[] }, { vk: [0, 1] as Term[], other: [1] as Term[] },
          { vk: [0] as Term[], other: [0, 1] as Term[] }, { vk: [1] as Term[], other: [0, 1] as Term[] },
        ]
      : [null]
    for (const rel of religion) for (const ku of art) for (const gw of pug.length ? geoWr : [])
      for (const continued of ['pug', gw].filter((id) => full('pug', 'geoWr').includes(id)))
        for (const split of splits) result.push(variant(fs1, nw1, second, rel, ku, gw, continued, split))
  }
  if (fs.length && nw.length) need(
    secondFound,
    'Dir fehlt ein zweites Wahlpflichtfach: eine weitere Fremdsprache, eine weitere Naturwissenschaft oder Informatik, vier Halbjahre lang. Mit Vertiefungskurs in der 12. Klasse darf es nach 12/2 enden.',
    'B2', 'B3',
  )
  return { variants: problems.length ? [] : result, problems }
}
