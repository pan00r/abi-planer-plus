/** 0 = 12/1, 1 = 12/2, 2 = 13/1, 3 = 13/2 */
export type Term = 0 | 1 | 2 | 3
export const TERMS: readonly Term[] = [0, 1, 2, 3]
export const TERM_NAMES = ['12/1', '12/2', '13/1', '13/2'] as const

export type Field = 'SLK' | 'GPR' | 'MINT'
export const FIELD_NAMES: Record<Field, string> = {
  SLK: 'sprachlich-literarisch-künstlerisch',
  GPR: 'gesellschaftswissenschaftlich',
  MINT: 'mathematisch-naturwissenschaftlich-technisch',
}

/** The step-by-step basis for "Wie wird das berechnet?". Produced by the calculation itself. */
export interface Explanation {
  title: string
  steps: { label: string; value: string }[]
  formula: string
  ruleIds: string[]
  notes?: string[]
}

export interface Course {
  subject: string
  terms: [boolean, boolean, boolean, boolean]
}

export type ExamForm = 'written' | 'oral'
export interface ExamChoice {
  subject: string
  form: ExamForm
}

export interface Plan {
  courses: Course[]
  leistungsfach: string
  exams: ExamChoice[]
  /** Half-years with a Sport exemption. */
  sportExempt?: [boolean, boolean, boolean, boolean]
}

export interface Problem {
  text: string
  ruleIds: string[]
}

/** One half-year result with its points, ready to be selected. */
export interface Item {
  subject: string
  term: Term
  points: number
}
export const itemKey = (i: { subject: string; term: Term }) => `${i.subject}:${i.term}`
