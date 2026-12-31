import { MinusIcon, PlusIcon } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { formatGrade, target, type Outlook, type TargetResult } from '@/rules'
import { Marker, type Mood } from '../Marker'
import type { Model } from '../model'
import { Explain, Leader, Notice } from '../parts'

const BEST = 10
const WORST = 40

const VERDICT: Record<Outlook, { title: string; mood: Mood }> = {
  geschafft: { title: 'Mach einfach so weiter!', mood: 'jubel' },
  realistisch: { title: 'Das ist realistisch.', mood: 'ruhig' },
  ehrgeizig: { title: 'Das ist ehrgeizig.', mood: 'ruhig' },
  unrealistisch: { title: 'Das wird sehr schwer.', mood: 'sorge' },
  unmoeglich: { title: 'Das geht nicht mehr.', mood: 'sorge' },
}

/** What the Textmarker says: what is needed against how it has gone so far. */
function reason({ outlook, everywhere, missing, ...r }: TargetResult): string {
  const average = r.average?.replace('≈', 'etwa')
  const open = everywhere.openTerms + everywhere.openExams > 0
  if (outlook === 'geschafft') return open ? `Mit deinem bisherigen Schnitt von ${average} Punkten erreichst du dein Ziel.` : 'Du hast dein Ziel erreicht.'
  if (outlook === 'unmoeglich') return open ? 'Auch mit 15 Punkten in allem, was noch offen ist, reicht es nicht.' : 'Alle Ergebnisse stehen fest.'
  const need = `Du brauchst ab jetzt überall ${everywhere.level} Punkte. ${average ? `Bisher hast du im Schnitt ${average}.` : ''}`
  return missing ? need : `${need} Die Gesamtpunkte passen, aber noch nicht alle Bedingungen.`
}

export function Ziel({ m }: { m: Model }) {
  const { data, p } = m
  const [goal, setGoal] = useState(() => Math.max(BEST, (p.grade ?? WORST + 1) - 1))
  const r = useMemo(() => target(data, goal), [data, goal])
  if (!r) return <div className="title"><h1>Noch kein Ziel</h1><Notice m={m} /></div>

  const { everywhere, examsOnly } = r
  const verdict = VERDICT[r.outlook]
  const perExam = examsOnly.openExams ? Math.ceil(examsOnly.pointsNeeded / 4 / examsOnly.openExams) : 0
  return <>
    <div className="title">
      <h1>Was brauchst du für diese Note?</h1>
      <div className="stepper">
        <button aria-label="Bessere Note" disabled={goal <= BEST} onClick={() => setGoal(goal - 1)}><MinusIcon /></button>
        <output className="figure">{formatGrade(goal)}</output>
        <button aria-label="Schlechtere Note" disabled={goal >= WORST} onClick={() => setGoal(goal + 1)}><PlusIcon /></button>
      </div>
      <div className="verdict" role="status">
        <Marker key={r.outlook} mood={verdict.mood} size={104} />
        <div><b>{verdict.title}</b><p>{reason(r)}</p></div>
      </div>
    </div>
    {everywhere.openTerms > 0 && (
      <Goal name="In allem, was noch offen ist" level={everywhere.level} unit="Punkte" impossible="nicht mehr möglich">
        Offen: {count(everywhere.openTerms, 'Halbjahresergebnis', 'Halbjahresergebnisse')}{everywhere.openExams > 0 && ` und ${count(everywhere.openExams, 'Prüfung', 'Prüfungen')}`}. Gemeint sind überall mindestens so viele Punkte.
      </Goal>
    )}
    {examsOnly.openExams > 0 && (
      <Goal name="Nur in den Prüfungen" level={examsOnly.level} unit="Punkte je Prüfung" impossible="allein damit nicht möglich">
        {examsOnly.level !== null ? 'Wenn deine offenen Halbjahre so laufen wie bisher.'
          : perExam > 15 ? `Du bräuchtest im Schnitt etwa ${perExam} Punkte je Prüfung. Mehr als 15 gibt es nicht.`
          : 'Auch mit 15 Punkten in jeder offenen Prüfung sind nicht alle Bedingungen erfüllt.'}
      </Goal>
    )}
    <Explain e={r.explanation} />
  </>
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function Goal({ name, level, unit, impossible, children }: { name: string; level: number | null; unit: string; impossible: string; children: ReactNode }) {
  return (
    <section className="goal">
      <h2><Leader name={name} />{level === null ? <em>{impossible}</em> : <span><b>{level}</b> {unit}</span>}</h2>
      <p className="hint">{children}</p>
    </section>
  )
}
