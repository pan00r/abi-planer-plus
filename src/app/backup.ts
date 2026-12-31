import { SUBJECTS, TERMS, W_SEMINAR, type Course, type HalfYearGrades, type SmallGrade, type StudentData, type TermEntry } from '@/rules'

/** One format for the device and for backup files. Raise the version when `StudentData` changes and convert older ones in `parse`. */
const APP = 'abi-planer-plus'
const VERSION = 1

export interface Backup { data: StudentData; savedAt?: string }

export const serialize = (data: StudentData, now = new Date()) => JSON.stringify({ app: APP, version: VERSION, savedAt: now.toISOString(), data })

/** A file can hold anything. Everything is checked and copied field by field, unknown fields are dropped. */
export function parse(text: string): Backup {
  let file: Obj
  try { file = object(JSON.parse(text)) } catch { throw new Error('Das ist keine Sicherung vom Abi-Planer Plus.') }
  if (file.app !== APP) throw new Error('Das ist keine Sicherung vom Abi-Planer Plus.')
  if (typeof file.version !== 'number' || file.version > VERSION) throw new Error('Diese Sicherung kommt aus einer neueren Version. Lade die App neu und versuch es noch einmal.')
  try {
    const savedAt = typeof file.savedAt === 'string' && !Number.isNaN(Date.parse(file.savedAt)) ? file.savedAt : undefined
    return { data: student(file.data), savedAt }
  } catch { throw new Error('Diese Sicherung ist beschädigt.') }
}

type Obj = Record<string, unknown>
const bad = (): never => { throw new Error('invalid') }
const object = (x: unknown): Obj => (typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Obj) : bad())
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : bad())
const whole = (x: unknown, max = 15): number => (Number.isInteger(x) && (x as number) >= 0 && (x as number) <= max ? (x as number) : bad())
const ids = new Set(SUBJECTS.map((s) => s.id))
const subjectId = (x: unknown): string => (typeof x === 'string' && ids.has(x) ? x : bad())
const courseId = (x: string) => (x === W_SEMINAR ? x : subjectId(x))
const four = (x: unknown): Course['terms'] => {
  const v = list(x)
  return v.length === 4 && v.every((b) => typeof b === 'boolean') ? (v as Course['terms']) : bad()
}
/** Copies the given keys if they are there. */
const points = <K extends string>(o: Obj, keys: readonly K[], max = 15) =>
  Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, whole(o[k], max)])) as Partial<Record<K, number>>

const small = (x: unknown): SmallGrade[] => list(x).map((g) => {
  const { points: p, weight } = object(g)
  return { points: whole(p), weight: typeof weight === 'number' && weight >= 0 && weight <= 100 ? weight : bad() }
})
const grades = (x: unknown): HalfYearGrades => {
  const o = object(x)
  return {
    ...points(o, ['schulaufgabe', 'projekt']), klein: small(o.klein),
    ...(o.praxis !== undefined && { praxis: small(o.praxis) }),
    ...(o.theorieKlein !== undefined && { theorieKlein: small(o.theorieKlein) }),
  }
}
const entry = (x: unknown): TermEntry => {
  const o = object(x)
  return { ...points(o, ['report', 'forecast']), ...(o.grades !== undefined && { grades: grades(o.grades) }) }
}

function student(x: unknown): StudentData {
  const o = object(x), plan = object(o.plan), seminar = object(o.seminar)
  const courses = list(plan.courses).map(object).map((c) => ({ subject: subjectId(c.subject), terms: four(c.terms) }))
  if (new Set(courses.map((c) => c.subject)).size !== courses.length) bad()
  return {
    plan: {
      courses,
      leistungsfach: subjectId(plan.leistungsfach),
      exams: list(plan.exams).map(object).map((e) => ({ subject: subjectId(e.subject), form: e.form === 'written' || e.form === 'oral' ? e.form : bad() })),
      ...(plan.sportExempt !== undefined && { sportExempt: four(plan.sportExempt) }),
    },
    entries: Object.fromEntries(Object.entries(object(o.entries)).map(([id, terms]) => {
      const own = object(terms)
      return [courseId(id), Object.fromEntries(TERMS.filter((t) => own[t] !== undefined).map((t) => [t, entry(own[t])]))]
    })),
    expected: Object.fromEntries(Object.entries(object(o.expected)).map(([id, p]) => [courseId(id), whole(p)])),
    seminar: { ...points(seminar, ['paper', 'talk']), ...points(seminar, ['forecast'], 30) },
    exams: Object.fromEntries(Object.entries(object(o.exams)).map(([id, e]) => {
      const exam = object(e)
      const result = exam.result === undefined ? undefined : object(exam.result)
      return [subjectId(id), {
        ...points(exam, ['forecast']),
        ...(result && { result: { main: whole(result.main), ...points(result, ['practical', 'additional']) } }),
      }]
    })),
  }
}
