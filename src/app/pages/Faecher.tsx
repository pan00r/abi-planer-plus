import type { Plan } from '@/rules'
import type { Model } from '../model'
import { More, Notice } from '../parts'
import { changeLeistungsfach } from '../plan'
import { CoursePicker, examCount, ExamPicker, LeistungsfachPicker } from './plan-parts'

export function Faecher({ m }: { m: Model }) {
  const { plan } = m.data
  const change = (f: (plan: Plan) => void) => m.update((d) => f(d.plan))
  return <>
    <div className="title">
      <h1>Deine Abiturfächer</h1>
      <p className="sum">{examCount(plan)}</p>
    </div>
    <ExamPicker plan={plan} change={change} />
    <section>
      <h2>Fächer ändern</h2>
      <p className="hint">Noten bleiben gespeichert, auch wenn du ein Fach abwählst.</p>
      <More label="Belegte Fächer"><CoursePicker plan={plan} change={change} /></More>
      <More label="Leistungsfach"><LeistungsfachPicker value={plan.leistungsfach} choose={(id) => change((p) => changeLeistungsfach(p, id))} /></More>
    </section>
    {/* Below the list and sticky, so that the rows stay put while you choose. */}
    {m.p.problems.length > 0 && <div className="docked"><Notice m={m} /></div>}
  </>
}
