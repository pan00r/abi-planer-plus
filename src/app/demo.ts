import type { Course, StudentData, Term, TermEntry } from '../rules'

/** Example student in 13/1. Prototype only. */
const c = (subject: string, terms = '1111'): Course => ({ subject, terms: [...terms].map((x) => x === '1') as Course['terms'] })
const reports = (a: number, b: number, sa?: number, ...klein: number[]): Partial<Record<Term, TermEntry>> => ({
  0: { report: a }, 1: { report: b },
  ...(sa !== undefined || klein.length ? { 2: { grades: { schulaufgabe: sa, klein: klein.map((points) => ({ points, weight: 1 })) } } } : {}),
})
export const demo: StudentData = {
  plan: {
    leistungsfach: 'englisch',
    courses: [
      c('deutsch'), c('mathematik'), c('englisch'), c('biologie'), c('physik'), c('geschichte'), c('pug', '1100'),
      c('geographie'), c('religion-ev'), c('musik'), c('sport'), c('vokalensemble', '1100'),
    ],
    exams: [
      { subject: 'deutsch', form: 'written' }, { subject: 'mathematik', form: 'oral' }, { subject: 'englisch', form: 'written' },
      { subject: 'biologie', form: 'oral' }, { subject: 'geographie', form: 'written' },
    ],
  },
  entries: {
    deutsch: reports(9, 10, 8, 11, 10), mathematik: reports(6, 7, 5, 8), englisch: reports(12, 11, 13, 12, 14),
    biologie: reports(10, 11, 12, 10), physik: reports(5, 4, undefined, 7), geschichte: reports(9, 8, 10, 9),
    pug: { 0: { report: 11 }, 1: { report: 10 } }, geographie: reports(12, 13, 11, 13), 'religion-ev': reports(12, 10),
    musik: reports(11, 13, 12, 12), sport: { 0: { report: 11 }, 1: { report: 12 } },
    vokalensemble: { 0: { report: 13 }, 1: { report: 14 } }, 'w-seminar': { 0: { report: 11 }, 1: { report: 12 } },
  },
  expected: {}, seminar: { paper: 12 }, exams: {},
}
