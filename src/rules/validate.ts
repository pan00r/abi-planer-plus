import { variants } from './requirements'
import { isAdvanced, isScience, subject } from './subjects'
import { FIELD_NAMES, TERMS, type ExamForm, type Field, type Plan, type Problem } from './types'

export const substitution = (plan: Plan): 'deutsch' | 'mathematik' | null => {
  const ids = plan.exams.map((e) => e.subject)
  return !ids.includes('deutsch') ? 'deutsch' : !ids.includes('mathematik') ? 'mathematik' : null
}

export function allowedForms(id: string, leistungsfach: string): ExamForm[] {
  if (id === leistungsfach) return id === 'kunst' || id === 'musik' ? ['written'] : ['written', 'oral']
  return subject(id).examForms
}

/** Checks the course programme only, without the choice of Abitur subjects. */
export function validateCourses(plan: Plan, programme = variants(plan)): Problem[] {
  const problems: Problem[] = []
  const add = (text: string, ...ruleIds: string[]) => problems.push({ text, ruleIds })
  const name = (id: string) => subject(id).name
  const lf = plan.leistungsfach
  if (!subject(lf).canBeLeistungsfach) add(`${name(lf)} kann kein Leistungsfach sein.`, 'B5')
  if (!plan.courses.find((c) => c.subject === lf)?.terms.every(Boolean)) add(`Dein Leistungsfach ${name(lf)} muss in allen vier Halbjahren belegt sein.`, 'B5')
  return [...problems, ...programme.problems]
}

/** Checks the course programme and the choice of Abitur subjects. An empty list means valid. */
export function validatePlan(plan: Plan, programme = variants(plan)): Problem[] {
  const problems = validateCourses(plan, programme)
  const add = (text: string, ...ruleIds: string[]) => problems.push({ text, ruleIds })
  const name = (id: string) => subject(id).name
  const lf = plan.leistungsfach
  const course = (id: string) => plan.courses.find((c) => c.subject === id)
  const { variants: vs } = programme

  const ids = plan.exams.map((e) => e.subject)
  if (ids.length !== 5 || new Set(ids).size !== 5) {
    add('Wähle fünf verschiedene Abiturfächer.', 'P1')
    return problems
  }
  if (!ids.includes(lf)) add(`Dein Leistungsfach ${name(lf)} muss Abiturfach sein.`, 'P1')

  const languages = ids.filter((id) => subject(id).group === 'fs')
  const sciences = ids.filter(isScience)
  const noDeutsch = !ids.includes('deutsch')
  const noMathe = !ids.includes('mathematik')
  if (noDeutsch && !(languages.length >= 2 && languages.includes(lf)))
    add('Deutsch kannst du nur durch zwei fortgeführte Fremdsprachen ersetzen. Eine davon muss dein Leistungsfach sein.', 'P2')
  if (noMathe) {
    const mint = [...sciences, ...ids.filter((id) => id === 'informatik')]
    if (!(mint.length >= 2 && sciences.length >= 1 && mint.includes(lf)))
      add('Mathematik kannst du nur durch zwei Naturwissenschaften oder eine Naturwissenschaft und Informatik ersetzen. Eines davon muss dein Leistungsfach sein.', 'P3')
    if (!ids.some((id) => ['fs', 'fsSpaet'].includes(subject(id).group)))
      add('Ohne Mathematik im Abitur musst du eine Fremdsprache als Abiturfach wählen.', 'P3', 'O5')
  }
  if (languages.length + sciences.length === 0)
    add('Unter deinen Abiturfächern fehlt eine fortgeführte Fremdsprache oder eine Naturwissenschaft.', 'P1')
  for (const field of ['SLK', 'GPR', 'MINT'] as Field[])
    if (!ids.some((id) => subject(id).field === field))
      add(`Unter deinen Abiturfächern fehlt ein Fach aus dem Aufgabenfeld „${FIELD_NAMES[field]}“.`, 'P1')

  for (const id of ids)
    if (id !== lf && !TERMS.every((t) => course(id)?.terms[t])) add(`${name(id)} muss als Abiturfach in allen vier Halbjahren belegt sein.`, 'P6')
  for (const { subject: id, form } of plan.exams) {
    const forms = allowedForms(id, lf)
    if (forms.length === 0) add(`${name(id)} kann ${id === 'sport' ? 'nur als Leistungsfach' : 'kein'} Abiturfach sein.`, 'P5')
    else if (!forms.includes(form)) add(`${name(id)} ist hier nur ${forms[0] === 'oral' ? 'mündlich' : 'schriftlich'} möglich.`, 'P5')
  }
  const written = plan.exams.filter((e) => e.form === 'written')
  if (written.length !== 3) add('Drei Prüfungen sind schriftlich, zwei mündlich.', 'P4')
  if (written.filter((e) => isAdvanced(e.subject, lf)).length < 2)
    add('Mindestens zwei schriftliche Prüfungen müssen aus Deutsch, Mathematik und deinem Leistungsfach kommen.', 'P4')

  if (vs.length) {
    const usable = vs.filter((v) => v.mandatoryCount <= 40 || (v.mandatoryCount === 41 && v.optionSubjects.length > 0))
    if (!usable.length) {
      const count = Math.min(...vs.map((v) => v.mandatoryCount))
      add(`Mit diesen Abiturfächern müsstest du ${count} Halbjahresleistungen einbringen. Erlaubt sind 40, mit Optionsregel 41. Wähle ein anderes Abiturfach.`, 'E10')
    }
  }
  return problems
}
