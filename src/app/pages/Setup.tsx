import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { TERM_NAMES, validateCourses, validatePlan, W_SEMINAR, type Problem, type StudentData, type Term } from '@/rules'
import { parse, serialize } from '../backup'
import { Fields } from '../EntryForm'
import { Marker } from '../Marker'
import { nameOf } from '../model'
import { chooseLeistungsfach } from '../plan'
import { read, write } from '../storage'
import { RestoreButton } from './Einstellungen'
import { CoursePicker, examCount, ExamPicker, LeistungsfachPicker, type PlanProps } from './plan-parts'

const STEPS = ['Leistungsfach', 'Fächer', 'Abiturfächer', 'Zeugnisse'] as const
const DRAFT = 'abi-planer:setup'

/** An interrupted setup goes on where it stopped. */
interface Draft { step: number; now: Term; data: StudentData | null }
const START: Draft = { step: 0, now: 0, data: null }
function loadDraft(): Draft {
  try {
    const d = JSON.parse(read(DRAFT) ?? '') as { step: number; now: Term; data: string }
    return { step: Math.min(STEPS.length, Math.max(0, Number(d.step) || 0)), now: ([0, 1, 2, 3] as const).find((t) => t === d.now) ?? 0, data: parse(d.data).data }
  } catch { return START }
}
export const clearDraft = () => write(DRAFT, null)

/** From the first start to the first grade. Step 0 is the welcome. */
export function Setup({ done, showDemo }: { done: (data: StudentData) => void; showDemo: () => void }) {
  const [draft, setDraft] = useState(loadDraft)
  const { step, now, data } = draft
  useEffect(() => { if (data) write(DRAFT, JSON.stringify({ step, now, data: serialize(data) })) }, [step, now, data])
  const update = (f: (d: StudentData) => void) => setDraft((s) => { const next = structuredClone(s.data!); f(next); return { ...s, data: next } })
  const go = (to: number) => { setDraft((s) => ({ ...s, step: to })); window.scrollTo(0, 0) }

  if (step === 0 || (!data && step > 1)) return <Welcome resume={data !== null} start={() => go(1)} restore={done} showDemo={showDemo} />

  const plan: PlanProps | null = data && { plan: data.plan, change: (f) => update((d) => f(d.plan)) }
  const problems = !data ? [] : step === 2 ? validateCourses(data.plan) : step === 3 ? validatePlan(data.plan) : []
  return (
    <div key={step} className="page setup">
      <div className="title">
        <p className="hint">Schritt {step} von {STEPS.length}</p>
        {step === 1 && <><h1>Was ist dein Leistungsfach?</h1><p className="sum">Das eine Fach, das du zusätzlich zu Deutsch und Mathematik auf erhöhtem Niveau hast.</p></>}
        {step === 2 && <><h1>Welche Fächer belegst du?</h1><p className="sum">Deutsch, Mathematik, Geschichte und Sport haben alle. Die sind schon dabei.</p></>}
        {step === 3 && <><h1>Was sind deine Abiturfächer?</h1><p className="sum">{examCount(data!.plan)}</p><p className="hint">Noch nicht sicher? Nimm, was am wahrscheinlichsten ist. Du kannst es jederzeit ändern.</p></>}
        {step === 4 && <><h1>Welche Zeugnisse hast du schon?</h1><p className="sum">Trag die Punkte ein, die du kennst. Den Rest kannst du später nachholen.</p></>}
      </div>

      {step === 1 && <LeistungsfachPicker value={data?.plan.leistungsfach} choose={(id) => setDraft((s) => ({ ...s, data: s.data?.plan.leistungsfach === id ? s.data : chooseLeistungsfach(s.data, id) }))} />}
      {step === 2 && <CoursePicker {...plan!} />}
      {step === 3 && <ExamPicker {...plan!} />}
      {step === 4 && <Reports data={data!} update={update} now={now} setNow={(t) => setDraft((s) => ({ ...s, now: t }))} />}

      {/* Always in the same place, whatever is missing above it. */}
      <div className="docked steps-nav" data-loose={step === 4 || undefined}>
        {data && <Missing problems={problems} />}
        <div className="actions">
          <Button variant="ghost" className="touch" onClick={() => go(step - 1)}>Zurück</Button>
          <Button className="primary" variant={problems.length ? 'outline' : 'default'} disabled={!data} onClick={() => (step === STEPS.length ? done(data!) : go(step + 1))}>
            {step === STEPS.length ? 'Fertig' : problems.length ? 'Trotzdem weiter' : 'Weiter'}
          </Button>
        </div>
      </div>
    </div>
  )
}

function Missing({ problems }: { problems: Problem[] }) {
  if (!problems.length) return null
  return <p className="todo" role="status"><b>Noch offen:</b> {problems[0]!.text}{problems.length > 1 && <> Und {problems.length - 1} {problems.length === 2 ? 'weiterer Punkt' : 'weitere Punkte'}.</>}</p>
}

function Welcome({ resume, start, restore, showDemo }: { resume: boolean; start: () => void; restore: (data: StudentData) => void; showDemo: () => void }) {
  return (
    <div className="page setup welcome">
      <div className="title">
        <Marker mood="jubel" size={148} />
        <h1>Abi-Planer Plus</h1>
        <p className="sum">Trag deine Noten ein und sieh sofort, wo deine Abiturnote steht und was du für dein Ziel noch brauchst.</p>
        <Button className="primary" onClick={start}>{resume ? 'Weiter einrichten' : 'Los geht’s'}</Button>
        <p className="hint">Dauert etwa drei Minuten. Für Gymnasien in Bayern, 12. und 13. Klasse.</p>
      </div>
      <div className="promises">
        <p><b>Deine Noten bleiben bei dir.</b> Kein Konto. Alles wird nur auf diesem Gerät gespeichert.</p>
        <p><b>Gerechnet wird nach der GSO.</b> Zu jeder Zahl kannst du nachlesen, wie sie entsteht.</p>
      </div>
      <div className="actions">
        <Button variant="ghost" className="touch" onClick={showDemo}>Erst ein Beispiel ansehen</Button>
        <RestoreButton restore={restore}>Sicherung laden</RestoreButton>
      </div>
    </div>
  )
}

function Reports({ data, update, now, setNow }: { data: StudentData; update: (f: (d: StudentData) => void) => void; now: Term; setNow: (t: Term) => void }) {
  const finished = ([0, 1, 2] as const).filter((t) => t < now)
  const [chosen, setChosen] = useState<Term>(0)
  const term = finished.find((t) => t === chosen) ?? finished[0]
  const ids = term === undefined ? [] : [
    ...data.plan.courses.filter((c) => c.terms[term] && !(c.subject === 'sport' && data.plan.sportExempt?.[term])).map((c) => c.subject),
    ...(term < 2 ? [W_SEMINAR] : []),
  ]
  return <>
    <section>
      <h2>In welchem Halbjahr bist du gerade?</h2>
      <ToggleGroup className="modes" aria-label="Aktuelles Halbjahr" spacing={0} value={[String(now)]} onValueChange={(v) => v[0] && setNow(Number(v[0]) as Term)}>
        {TERM_NAMES.map((name, t) => <ToggleGroupItem key={name} value={String(t)}>{name}</ToggleGroupItem>)}
      </ToggleGroup>
    </section>
    {term === undefined
      ? <p className="foot">Dann hast du noch kein Zeugnis aus der Oberstufe. Deine ersten Noten trägst du gleich auf der Startseite ein.</p>
      : <section className="reports">
          <h2>Punkte im Zeugnis {finished.length === 1 && TERM_NAMES[term]}</h2>
          {finished.length > 1 && <ToggleGroup className="modes" aria-label="Zeugnis" spacing={0} value={[String(term)]} onValueChange={(v) => v[0] && setChosen(Number(v[0]) as Term)}>
            {finished.map((t) => <ToggleGroupItem key={t} value={String(t)}>{TERM_NAMES[t]}</ToggleGroupItem>)}
          </ToggleGroup>}
          <Fields follow key={term} groups={ids.map((id) => ({ label: nameOf(id), slots: [{
            key: id, label: `${nameOf(id)} ${TERM_NAMES[term]}`, value: data.entries[id]?.[term]?.report,
            set: (v) => update((d) => { ((d.entries[id] ??= {})[term] ??= {}).report = v }),
          }] }))} />
        </section>}
  </>
}
