import { describe, expect, it } from 'vitest'
import { isPassed, project, SUBJECTS, validateCourses, validatePlan, type StudentData } from '@/rules'
import { parse, serialize } from './backup'
import { demo } from './demo'
import { derive } from './model'
import { addCourse, changeLeistungsfach, chooseLeistungsfach, isLocked, missesExamSubject, newStudent, removeCourse, toggleTerm } from './plan'

/** What a student taps in the first-time setup. */
function setUp(): StudentData {
  const d = newStudent('englisch')
  for (const id of ['religion-kath', 'kunst', 'biologie', 'physik', 'pug', 'geographie']) addCourse(d.plan, id)
  d.plan.exams.push({ subject: 'biologie', form: 'oral' }, { subject: 'pug', form: 'oral' })
  return d
}

describe('first-time setup', () => {
  it('leads to a valid plan with the usual lengths', () => {
    const { plan } = setUp()
    expect(validatePlan(plan)).toEqual([])
    expect(plan.courses.find((c) => c.subject === 'geographie')!.terms).toEqual([true, true, false, false])
  })
  it('names what is missing while subjects are being chosen', () => {
    expect(validateCourses(newStudent('englisch').plan).length).toBeGreaterThan(0)
    expect(validateCourses(setUp().plan)).toEqual([])
  })
  it('works for every Leistungsfach', () => {
    for (const id of ['geschichte', 'sport', 'musik', 'ethik', 'pug', 'latein']) {
      const { plan } = newStudent(id)
      expect(plan.courses.filter((c) => c.subject === id)).toHaveLength(1)
      expect(plan.exams.map((e) => e.subject)).toContain(id)
    }
  })
  it('keeps the chosen subjects when the Leistungsfach changes', () => {
    expect(chooseLeistungsfach(newStudent('englisch'), 'physik').plan.courses.map((c) => c.subject)).not.toContain('englisch')
    expect(chooseLeistungsfach(setUp(), 'physik').plan.courses.map((c) => c.subject)).toEqual(expect.arrayContaining(['englisch', 'kunst', 'physik']))
  })
  it('shows a grade once every subject has one result', () => {
    const d = setUp()
    expect(derive(d)).toMatchObject({ grade: null, status: { kind: 'offen' } })
    for (const id of [...d.plan.courses.map((c) => c.subject), 'w-seminar']) d.entries[id] = { 0: { report: 10 } }
    expect(isPassed(project(d))).toBe(true)
    expect(derive(d).grade).not.toBeNull()
  })
})

describe('changing subjects', () => {
  it('keeps one religion', () => {
    const { plan } = setUp()
    addCourse(plan, 'ethik')
    expect(plan.courses.map((c) => c.subject)).not.toContain('religion-kath')
  })
  it('keeps one of Geographie, Geographie (Geologie) and Wirtschaft und Recht', () => {
    const { plan } = setUp()
    for (const id of ['wr', 'geographie-geologie', 'geographie', 'geographie-geologie', 'wr', 'geographie']) {
      addCourse(plan, id)
      expect(plan.courses.map((c) => c.subject).filter((x) => ['geographie', 'geographie-geologie', 'wr'].includes(x))).toEqual([id])
      expect(validatePlan(plan)).toEqual([])
    }
  })
  it('keeps the grades of a replaced subject but not its exam', () => {
    const d = setUp()
    toggleTerm(d.plan, 'pug', 3)
    removeCourse(d.plan, 'geographie')
    addCourse(d.plan, 'geographie')
    d.plan.exams.push({ subject: 'geographie', form: 'oral' })
    d.entries['geographie'] = { 0: { report: 12 } }
    addCourse(d.plan, 'wr')
    expect(d.plan.exams.map((e) => e.subject)).toEqual(['deutsch', 'mathematik', 'englisch', 'biologie'])
    addCourse(d.plan, 'geographie')
    expect(project(d).values['geographie']![0]).toMatchObject({ points: 12 })
  })
  it('continues one of PuG and the chosen subject in grade 13', () => {
    const { plan } = setUp()
    const terms = (id: string) => plan.courses.find((c) => c.subject === id)!.terms
    addCourse(plan, 'wr')
    expect([terms('pug'), terms('wr')]).toEqual([[true, true, true, true], [true, true, false, false]])
    for (const t of [2, 3]) { toggleTerm(plan, 'pug', t); toggleTerm(plan, 'wr', t) }
    addCourse(plan, 'geographie')
    expect([terms('pug'), terms('geographie')]).toEqual([[true, true, false, false], [true, true, true, true]])
  })
  it('lets either be deselected in an older plan with Geographie and Wirtschaft und Recht', () => {
    for (const id of ['geographie', 'wr']) {
      const { plan } = setUp()
      plan.courses.push({ subject: 'wr', terms: [true, true, false, false] })
      expect([isLocked(plan, 'geographie'), isLocked(plan, 'wr')]).toEqual([false, false])
      removeCourse(plan, id)
      expect(validatePlan(plan)).toEqual([])
    }
  })
  it('keeps the exam when the Leistungsfach changes in such a plan', () => {
    const { plan } = setUp()
    changeLeistungsfach(plan, 'geographie')
    plan.courses.push({ subject: 'wr', terms: [true, true, false, false] })
    expect([isLocked(plan, 'geographie'), isLocked(plan, 'wr')]).toEqual([true, false])
    changeLeistungsfach(plan, 'wr')
    expect(plan.courses.map((c) => c.subject)).not.toContain('geographie')
    expect(validatePlan(plan)).toEqual([])
  })
  it('drops exams that are not possible any more', () => {
    const { plan } = setUp()
    toggleTerm(plan, 'biologie', 3)
    expect(plan.exams.map((e) => e.subject)).not.toContain('biologie')
    removeCourse(plan, 'pug')
    expect(plan.exams).toHaveLength(3)
  })
  it('moves the exam to the new Leistungsfach', () => {
    const { plan } = setUp()
    changeLeistungsfach(plan, 'physik')
    expect(plan.exams.map((e) => e.subject)).toEqual(['deutsch', 'mathematik', 'physik', 'biologie', 'pug'])
  })
  it.each([['ethik', 'religion-kath'], ['geographie', 'wr'], ['wr', 'geographie']])('replaces %s by %s as Leistungsfach and keeps the exam', (from, to) => {
    const { plan } = setUp()
    changeLeistungsfach(plan, from)
    changeLeistungsfach(plan, to)
    expect(plan.courses.map((c) => c.subject)).not.toContain(from)
    expect(plan.exams).toContainEqual({ subject: to, form: 'written' })
    expect(validatePlan(plan)).toEqual([])
  })
  it('changes nothing when the Leistungsfach is chosen again', () => {
    const { plan } = newStudent('geographie')
    plan.courses.push({ subject: 'wr', terms: [true, true, true, true] })
    const before = structuredClone(plan)
    changeLeistungsfach(plan, 'geographie')
    expect(plan).toEqual(before)
  })
  it('locks the alternatives to the Leistungsfach', () => {
    const locked = (id: string) => SUBJECTS.filter((s) => isLocked(newStudent(id).plan, s.id)).map((s) => s.id)
    expect(locked('ethik')).toEqual(['religion-ev', 'religion-kath', 'religion-andere', 'ethik'])
    expect(locked('geographie')).toEqual(['geographie', 'geographie-geologie', 'wr'])
    expect(locked('wr')).toEqual(['geographie', 'geographie-geologie', 'wr'])
    expect(locked('englisch')).toEqual(['englisch'])
  })
  it('locks a subject that is taken only if it is the Leistungsfach', () => {
    const { plan } = newStudent('ethik')
    plan.courses.push({ subject: 'religion-ev', terms: [true, true, true, true] })
    expect(isLocked(plan, 'religion-ev')).toBe(false)
    expect(isLocked(plan, 'ethik')).toBe(true)
  })
  it('says that an Abiturfach needs all four half-years only if a subject is missing for that reason', () => {
    const { plan } = setUp()
    expect(missesExamSubject(plan)).toBe(true) // Geographie ends after grade 12
    removeCourse(plan, 'geographie')
    expect(missesExamSubject(plan)).toBe(false)
    toggleTerm(plan, 'kunst', 3)
    expect(missesExamSubject(plan)).toBe(true)
    toggleTerm(plan, 'kunst', 3)
    expect(missesExamSubject(plan)).toBe(false)
  })
  it.each(['sport', 'vk-deutsch', 'vk-mathematik', 'psychologie', 'astrophysik'])('never misses %s as an Abiturfach', (id) => {
    const { plan } = setUp()
    removeCourse(plan, 'geographie')
    addCourse(plan, id)
    plan.courses.find((c) => c.subject === id)!.terms = [true, true, false, false]
    expect(missesExamSubject(plan)).toBe(false)
  })
  it('leaves exempted Sport half-years empty', () => {
    const d = setUp()
    d.plan.sportExempt = [true, true, true, true]
    expect(validatePlan(d.plan)).toEqual([])
    expect(derive(d).otherRows.find((r) => r.id === 'sport')!.cells).toEqual([null, null, null, null, null])
  })
})

describe('warning', () => {
  const graded = (points: number) => {
    const d = setUp()
    for (const id of [...d.plan.courses.map((c) => c.subject), 'w-seminar']) d.entries[id] = { 0: { report: points } }
    return d
  }
  it('leads to the courses for a problem with the course programme', () => {
    const d = setUp()
    removeCourse(d.plan, 'kunst')
    expect(derive(d).status).toMatchObject({ kind: 'warnung', target: 'courses' })
  })
  it('leads to the courses for a shortened Leistungsfach', () => {
    const d = setUp()
    d.plan.courses.find((c) => c.subject === 'englisch')!.terms[3] = false
    expect(derive(d).status).toMatchObject({ kind: 'warnung', target: 'courses' })
  })
  it('leads to the exams if only they are wrong', () => {
    const d = setUp()
    d.plan.exams.pop()
    expect(derive(d).status).toMatchObject({ kind: 'warnung', target: 'exams' })
  })
  it('leads to the courses first if both are wrong', () => {
    const d = setUp()
    removeCourse(d.plan, 'biologie')
    expect(d.plan.exams).toHaveLength(4)
    expect(derive(d).status).toMatchObject({ kind: 'warnung', target: 'courses' })
  })
  it.each([['failed conditions', 1], ['0 points', 0]])('leads nowhere for %s', (_, points) => {
    expect(derive(graded(points)).status).toMatchObject({ kind: 'warnung', target: null })
  })
})

describe('backup', () => {
  const full: StudentData = {
    ...structuredClone(demo),
    seminar: { paper: 12, talk: 9 }, expected: { musik: 11 },
    exams: { deutsch: { result: { main: 9, additional: 11 } } },
  }
  full.plan.sportExempt = [true, false, false, false]
  it('returns exactly what was saved', () => {
    expect(parse(serialize(full)).data).toEqual(JSON.parse(JSON.stringify(full)))
  })
  it('accepts a plan with both Geographie and Wirtschaft und Recht', () => {
    const both = setUp()
    both.plan.courses.push({ subject: 'wr', terms: [true, true, false, false] })
    const { data } = parse(serialize(both))
    expect(data).toEqual(both)
    expect(validatePlan(data.plan)).toEqual([])
  })
  it.each([
    ['no JSON', 'hallo'], ['another file', '{"a":1}'], ['null', 'null'],
    ['a newer version', serialize(full).replace('"version":1', '"version":2')],
    ['16 points', serialize(full).replace('"main":9', '"main":16')],
    ['an unknown subject', serialize(full).replaceAll('"musik"', '"zaubern"')],
    ['missing parts', serialize({} as StudentData)],
  ])('refuses %s', (_, text) => { expect(() => parse(text)).toThrow(/Sicherung/) })
  it('drops what it does not know', () => {
    expect(parse(serialize({ ...full, extra: 1 } as StudentData)).data).not.toHaveProperty('extra')
  })
})
