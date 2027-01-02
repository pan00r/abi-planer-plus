import type { ReactNode } from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { subject, SUBJECTS, TERM_NAMES, TERMS, type Course, type ExamForm, type Group, type Plan, type Subject } from '@/rules'
import { EXAM_FORM } from '../model'
import { Leader, More } from '../parts'
import { addCourse, CORE, examFormsOf, isComplete, isLocked, removeCourse, toggleExemption, toggleTerm } from '../plan'

/** Shared by the first-time setup and the Fächer page. */
export interface PlanProps { plan: Plan; change: (f: (plan: Plan) => void) => void }

function Chip({ on, onClick, disabled, label, children }: { on: boolean; onClick: () => void; disabled?: boolean; label?: string; children: ReactNode }) {
  return <button type="button" className="chip" aria-pressed={on} aria-label={label} disabled={disabled} onClick={onClick}>{children}</button>
}
function Chips({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return <section role="group" aria-label={title}><h2>{title}</h2>{hint && <p className="hint">{hint}</p>}<div className="chips">{children}</div></section>
}

/** Lehrplanalternativen are rare, so they sit with the other special courses. */
const ALTERNATIVES = ['physik-bio', 'physik-astro', 'geographie-geologie']
const regular = (...groups: Group[]) => SUBJECTS.filter((s) => groups.includes(s.group) && !ALTERNATIVES.includes(s.id))

export function LeistungsfachPicker({ value, choose }: { value?: string; choose: (id: string) => void }) {
  const group = (title: string, ...groups: Group[]) => (
    <Chips title={title}>
      {regular(...groups).filter((s) => s.canBeLeistungsfach).map((s) => <Chip key={s.id} on={s.id === value} onClick={() => choose(s.id)}>{s.name}</Chip>)}
    </Chips>
  )
  return <>
    {group('Fremdsprachen', 'fs')}
    {group('Naturwissenschaften und Informatik', 'nw', 'inf')}
    {group('Gesellschaft', 'geschichte', 'pug', 'geoWr', 'religion')}
    {group('Kunst, Musik und Sport', 'kunstMusik', 'sport')}
  </>
}

/** Which subjects, then for how long. Deutsch, Mathematik, Geschichte and Sport are fixed. */
export function CoursePicker({ plan, change }: PlanProps) {
  const has = (id: string) => plan.courses.some((c) => c.subject === id)
  const chips = (subjects: Subject[]) => subjects.map((s) => (
    <Chip key={s.id} on={has(s.id)} disabled={isLocked(plan, s.id)} onClick={() => change((p) => (has(s.id) ? removeCourse(p, s.id) : addCourse(p, s.id)))}>{s.name}</Chip>
  ))
  const special = SUBJECTS.filter((s) => ALTERNATIVES.includes(s.id) || ['fsSpaet', 'infSpaet', 'profil'].includes(s.group))
  const chosen = plan.courses.filter((c) => !CORE.includes(c.subject))
  return <>
    <Chips title="Religion oder Ethik">{chips(regular('religion'))}</Chips>
    <Chips title="Kunst oder Musik">{chips(regular('kunstMusik'))}</Chips>
    <Chips title="Fremdsprachen" hint="Alle, die du in der Oberstufe weiterführst.">{chips(regular('fs'))}</Chips>
    <Chips title="Naturwissenschaften und Informatik">{chips(regular('nw', 'inf'))}</Chips>
    <Chips title="Gesellschaft" hint="Politik und Gesellschaft, dazu Geographie oder Wirtschaft und Recht.">{chips(regular('pug', 'geoWr'))}</Chips>
    <More label="Vertiefungskurse und Zusatzfächer"><div className="chips">{chips(regular('vkDeutsch', 'vkMathe', 'zusatz'))}</div></More>
    <More label="Spät beginnende und besondere Fächer"><div className="chips">{chips(special)}</div></More>

    {chosen.length > 0 && <section>
      <h2>Wie lange belegst du sie?</h2>
      <p className="hint">Tipp auf ein Halbjahr, in dem du das Fach nicht hast.</p>
      {chosen.map((c) => <Terms key={c.subject} name={subject(c.subject).name} on={c.terms} locked={c.subject === plan.leistungsfach} toggle={(t) => change((p) => toggleTerm(p, c.subject, t))} />)}
    </section>}

    {plan.leistungsfach !== 'sport' && <More label="Vom Sport befreit?">
      <p className="hint">Wähl die Halbjahre mit Befreiung. Ob du dafür ein anderes Fach brauchst, sagt dir deine Schule.</p>
      <Terms name="Befreit in" on={plan.sportExempt ?? [false, false, false, false]} toggle={(t) => change((p) => toggleExemption(p, t))} />
    </More>}
  </>
}

function Terms({ name, on, locked, toggle }: { name: string; on: readonly boolean[]; locked?: boolean; toggle: (term: number) => void }) {
  return (
    <div className="choice" role="group" aria-label={name}>
      <Leader name={name} note={locked ? 'Leistungsfach' : undefined} />
      <div className="terms">{TERMS.map((t) => <Chip key={t} on={on[t]!} disabled={locked} label={`${name} ${TERM_NAMES[t]}`} onClick={() => toggle(t)}>{TERM_NAMES[t]}</Chip>)}</div>
    </div>
  )
}

export const examCount = ({ exams }: Plan) => {
  const written = exams.filter((e) => e.form === 'written').length
  return `Du brauchst drei schriftliche und zwei mündliche Prüfungen. Gewählt: ${written} schriftlich, ${exams.length - written} mündlich.`
}

export function ExamPicker({ plan, change }: PlanProps) {
  const possible = plan.courses.filter((c) => examFormsOf(c, plan.leistungsfach).length > 0)
  const others = plan.courses.filter((c) => !possible.includes(c))
  return <>
    <section>
      <h2>Als Abiturfach möglich</h2>
      {possible.map((c) => <ExamChoice key={c.subject} plan={plan} change={change} course={c} />)}
    </section>
    {others.length > 0 && <section>
      <h2>Nicht als Abiturfach möglich</h2>
      {others.map((c) => <div key={c.subject} className="choice"><Leader name={subject(c.subject).name} /><span>{whyNot(c)}</span></div>)}
    </section>}
  </>
}

const NONE = 'none'
const whyNot = (c: Course) => (c.subject === 'sport' ? 'nur als Leistungsfach' : isComplete(c) ? 'kein Abiturfach' : 'nicht in allen Halbjahren belegt')

function ExamChoice({ plan, change, course }: PlanProps & { course: Course }) {
  const id = course.subject
  const { name } = subject(id)
  const choose = (form: string) => change((p) => {
    p.exams = p.exams.filter((e) => e.subject !== id)
    if (form !== NONE) p.exams.push({ subject: id, form: form as ExamForm })
  })
  return (
    <div className="choice">
      <Leader name={name} note={id === plan.leistungsfach ? 'Leistungsfach' : undefined} />
      <ToggleGroup className="modes" aria-label={`Abitur in ${name}`} spacing={0} value={[plan.exams.find((e) => e.subject === id)?.form ?? NONE]} onValueChange={(v) => v[0] && choose(String(v[0]))}>
        <ToggleGroupItem value={NONE}>kein Abitur</ToggleGroupItem>
        {(['written', 'oral'] as const).map((f) => (
          <ToggleGroupItem key={f} value={f} disabled={!examFormsOf(course, plan.leistungsfach).includes(f)}>{EXAM_FORM[f]}</ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
