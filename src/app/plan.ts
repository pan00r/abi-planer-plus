import { allowedForms, subject, type Course, type Group, type Plan, type StudentData } from '@/rules'

type Terms = Course['terms']
const ALL: Terms = [true, true, true, true]
const GRADE_12: Terms = [true, true, false, false]

/** Compulsory for everyone (B1), so there is nothing to choose. */
export const CORE = ['deutsch', 'mathematik', 'geschichte', 'sport']

const isComplete = (c: Course) => c.terms.every(Boolean)
export const examFormsOf = (c: Course, leistungsfach: string) => (isComplete(c) ? allowedForms(c.subject, leistungsfach) : [])
/** A taken subject could be an Abiturfach if it were taken in all four half-years (P6). */
export const missesExamSubject = ({ courses, leistungsfach }: Plan) => courses.some((c) => !isComplete(c) && allowedForms(c.subject, leistungsfach).length > 0)

/**
 * Groups of which a student takes one subject. For Geographie/WR this is a limit of the picker, not a GSO rule: § 19 Abs. 1 S. 6 GSO
 * requires one of the two and does not clearly forbid both. So validation accepts both, and saved plans that contain them stay as they are.
 */
const EITHER_OR: Group[] = ['religion', 'geoWr']
const areAlternatives = (a: string, b: string) => a !== b && subject(a).group === subject(b).group && EITHER_OR.includes(subject(a).group)

/** The Leistungsfach stays, so nothing that would replace it can be chosen. A subject already taken can always be deselected. */
export const isLocked = ({ leistungsfach, courses }: Plan, id: string) =>
  id === leistungsfach || (areAlternatives(id, leistungsfach) && !courses.some((c) => c.subject === id))

/** A new student. The Leistungsfach is the one thing that has to be known first. */
export function newStudent(leistungsfach: string): StudentData {
  const plan: Plan = {
    leistungsfach,
    courses: CORE.map((id) => ({ subject: id, terms: [...ALL] })),
    // The usual case (P1). Everything can be changed in the Abiturfächer step.
    exams: [{ subject: 'deutsch', form: 'written' }, { subject: 'mathematik', form: 'written' }],
  }
  const data: StudentData = { plan, entries: {}, expected: {}, seminar: {}, exams: {} }
  addCourse(plan, leistungsfach)
  if (!plan.exams.some((e) => e.subject === leistungsfach)) plan.exams.push({ subject: leistungsfach, form: 'written' })
  return data
}

export function addCourse(plan: Plan, id: string) {
  const { group } = subject(id)
  for (const c of plan.courses.filter((x) => areAlternatives(x.subject, id))) removeCourse(plan, c.subject)
  if (plan.courses.some((c) => c.subject === id)) return
  const social = plan.courses.some((c) => ['pug', 'geoWr'].includes(subject(c.subject).group) && isComplete(c))
  // Usual lengths. One of PuG and Geographie/WR continues in grade 13 (B4).
  const short = id !== plan.leistungsfach && (['vkDeutsch', 'vkMathe', 'zusatz'].includes(group) || (social && ['pug', 'geoWr'].includes(group)))
  plan.courses.push({ subject: id, terms: short ? [...GRADE_12] : [...ALL] })
}

/** Entered grades stay in the data, so a subject removed by mistake comes back complete. */
export function removeCourse(plan: Plan, id: string) {
  plan.courses = plan.courses.filter((c) => c.subject !== id)
  tidyExams(plan)
}

export function toggleTerm(plan: Plan, id: string, term: number) {
  const course = plan.courses.find((c) => c.subject === id)
  if (!course) return
  course.terms[term] = !course.terms[term]
  if (course.terms.some(Boolean)) tidyExams(plan)
  else removeCourse(plan, id)
}

export function changeLeistungsfach(plan: Plan, id: string) {
  const old = plan.leistungsfach
  // Adding it again would remove the alternatives that an older plan may contain.
  if (id === old) return
  // Moved first: adding the new subject may remove the old one and its exam.
  const exams = plan.exams.some((e) => e.subject === id) ? plan.exams : plan.exams.map((e) => (e.subject === old ? { ...e, subject: id } : e))
  plan.leistungsfach = id
  addCourse(plan, id)
  plan.courses.find((c) => c.subject === id)!.terms = [...ALL]
  if (id === 'sport') delete plan.sportExempt
  plan.exams = exams
  tidyExams(plan)
}

/** In the setup: starts over while nothing else is chosen yet, later keeps all subjects and grades. */
export function chooseLeistungsfach(data: StudentData | null, id: string): StudentData {
  if (!data || data.plan.courses.every((c) => CORE.includes(c.subject) || c.subject === data.plan.leistungsfach)) return newStudent(id)
  const next = structuredClone(data)
  changeLeistungsfach(next.plan, id)
  return next
}

/** An exam that is not possible any more would have no switch to turn it off. */
function tidyExams(plan: Plan) {
  plan.exams = plan.exams.flatMap((e) => {
    const course = plan.courses.find((c) => c.subject === e.subject)
    const forms = course ? examFormsOf(course, plan.leistungsfach) : []
    return forms.includes(e.form) ? [e] : forms[0] ? [{ ...e, form: forms[0] }] : []
  })
}
