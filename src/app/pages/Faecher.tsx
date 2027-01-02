import { useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import type { Plan } from '@/rules'
import type { Model, PlanSection } from '../model'
import { More, Notice } from '../parts'
import { changeLeistungsfach } from '../plan'
import { CoursePicker, examCount, ExamPicker, LeistungsfachPicker } from './plan-parts'

/** `section` is set when a warning led here. It is open and has the focus from the first paint. */
export function Faecher({ m, section }: { m: Model; section?: PlanSection }) {
  const { plan } = m.data
  const exams = useRef<HTMLHeadingElement>(null)
  const courses = useRef<HTMLElement>(null)
  // A change can add or remove a row in the list of Abiturfächer. What is tapped below it stays under the finger.
  const change = (f: (plan: Plan) => void) => {
    const before = courses.current!.getBoundingClientRect().top
    flushSync(() => m.update((d) => f(d.plan)))
    window.scrollBy(0, courses.current!.getBoundingClientRect().top - before)
  }
  useLayoutEffect(() => {
    if (section === 'exams') exams.current!.focus({ preventScroll: true })
    if (section !== 'courses') return
    courses.current!.querySelector('button')!.focus({ preventScroll: true })
    courses.current!.scrollIntoView()
  }, [section])
  return <>
    <div className="title">
      <h1 ref={exams} tabIndex={-1}>Deine Abiturfächer</h1>
      <p className="sum">{examCount(plan)}</p>
    </div>
    <ExamPicker plan={plan} change={change} />
    <section ref={courses}>
      <h2>Fächer ändern</h2>
      <p className="hint">Noten bleiben gespeichert, auch wenn du ein Fach abwählst.</p>
      <More label="Belegte Fächer" open={section === 'courses'}><CoursePicker plan={plan} change={change} /></More>
      <More label="Leistungsfach"><LeistungsfachPicker value={plan.leistungsfach} choose={(id) => change((p) => changeLeistungsfach(p, id))} /></More>
    </section>
    {/* Below the list and sticky, so that the rows stay put while you choose. */}
    {m.p.problems.length > 0 && <div className="docked"><Notice m={m} here /></div>}
  </>
}
