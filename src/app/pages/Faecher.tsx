import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { allowedForms, subject, type Course, type ExamForm } from '@/rules'
import { EXAM_FORM, type Model } from '../model'
import { Leader, Notice } from '../parts'

const NONE = 'none'

export function Faecher({ m }: { m: Model }) {
  const { plan } = m.data
  const written = plan.exams.filter((e) => e.form === 'written').length
  const possible = plan.courses.filter((c) => formsOf(c, plan.leistungsfach).length > 0)
  const others = plan.courses.filter((c) => !possible.includes(c))
  return <>
    <div className="title">
      <h1>Deine Abiturfächer</h1>
      <p className="sum">Du brauchst drei schriftliche und zwei mündliche Prüfungen. Gewählt: {written} schriftlich, {plan.exams.length - written} mündlich.</p>
    </div>
    <section>
      <h2>Als Abiturfach möglich</h2>
      {possible.map((c) => <ExamChoice key={c.subject} m={m} course={c} />)}
    </section>
    {others.length > 0 && <section>
      <h2>Nicht als Abiturfach möglich</h2>
      {others.map((c) => <div key={c.subject} className="choice"><Leader name={subject(c.subject).name} /><span>{whyNot(c)}</span></div>)}
    </section>}
    {/* Below the list and sticky, so that the rows stay put while you choose. */}
    {m.p.problems.length > 0 && <div className="docked"><Notice m={m} /></div>}
  </>
}

const formsOf = (c: Course, leistungsfach: string) => (c.terms.every(Boolean) ? allowedForms(c.subject, leistungsfach) : [])

const whyNot = (c: Course) => (c.subject === 'sport' ? 'nur als Leistungsfach' : c.terms.every(Boolean) ? 'kein Abiturfach' : 'nicht in allen Halbjahren belegt')

function ExamChoice({ m, course }: { m: Model; course: Course }) {
  const { plan } = m.data
  const id = course.subject
  const { name } = subject(id)
  const choose = (form: string) => m.update((d) => {
    d.plan.exams = d.plan.exams.filter((e) => e.subject !== id)
    if (form !== NONE) d.plan.exams.push({ subject: id, form: form as ExamForm })
  })
  return (
    <div className="choice">
      <Leader name={name} note={id === plan.leistungsfach ? 'Leistungsfach' : undefined} />
      <ToggleGroup className="modes" aria-label={`Abitur in ${name}`} spacing={0} value={[plan.exams.find((e) => e.subject === id)?.form ?? NONE]} onValueChange={(v) => v[0] && choose(String(v[0]))}>
        <ToggleGroupItem value={NONE}>kein Abitur</ToggleGroupItem>
        {(['written', 'oral'] as const).map((f) => (
          <ToggleGroupItem key={f} value={f} disabled={!formsOf(course, plan.leistungsfach).includes(f)}>{EXAM_FORM[f]}</ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
