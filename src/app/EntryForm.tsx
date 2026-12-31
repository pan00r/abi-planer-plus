import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatGrade } from '@/rules'
import { entryModel, type Slot, type SlotGroup } from './entry'
import { keyOf, same, type CellRef, type Model } from './model'
import { Explain } from './parts'

const WEIGHTS = [0.5, 1, 1.5, 2, 3]
const POINTS = Array.from({ length: 16 }, (_, i) => 15 - i)
const decimal = (n: number) => String(n).replace('.', ',')
const isField = (target: EventTarget | null) => target instanceof Element && target.matches('input, select, textarea')

/** Opens inside the page, right under the subject. */
export function EntryForm({ m, cell }: { m: Model; cell: CellRef }) {
  const model = entryModel(cell, m)
  const [modeId, setModeId] = useState(model.initialMode)
  const mode = model.modes.find((x) => x.id === modeId) ?? model.modes[0]!
  const why = [...m.examRows, ...m.otherRows].flatMap((r) => r.cells).find((c) => c && same(cell, c.ref))?.why
  const { select } = m
  const id = keyOf(cell)
  const close = useCallback(() => {
    document.getElementById(id)?.focus({ preventScroll: true })
    select(null)
  }, [id, select])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !isField(e.target)) close() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  return (
    <>
      <div className="entry-head"><h3>{model.title}</h3><Button variant="ghost" className="touch" onClick={close}>Fertig</Button></div>
      {model.modes.length > 1 && (
        <ToggleGroup className="modes" aria-label="Art der Eingabe" spacing={0} value={[mode.id]} onValueChange={(v) => v[0] && setModeId(String(v[0]))}>
          {model.modes.map((x) => <ToggleGroupItem key={x.id} value={x.id}>{x.label}</ToggleGroupItem>)}
        </ToggleGroup>
      )}
      <Fields key={mode.id} groups={mode.groups} />
      {mode.note && <p className="hint">{mode.note}</p>}
      {model.result && <div className="entry-result">
        <div className="entry-sums">
          <p>{model.result.label} <b>{model.result.points}</b> {model.result.suffix}</p>
          {/* The big grade is scrolled away by now, but it is what every entry is about. */}
          {m.grade !== null && <p>Abiturnote jetzt <b>{formatGrade(m.grade)}</b></p>}
        </div>
        {why && <p className="hint">Zählt nicht. {why}</p>}
        <Explain e={model.result.explanation} />
      </div>}
    </>
  )
}

/** All fields share one pad: pick a field, tap the points. The next empty field is ready straight away. */
export function Fields({ groups, follow }: { groups: SlotGroup[]; follow?: boolean }) {
  const slots = groups.flatMap((g) => g.slots)
  const [key, setKey] = useState(() => (slots.find((s) => s.value === undefined) ?? slots[0])!.key)
  const slot = slots.find((s) => s.key === key) ?? slots[0]!
  // In a long list the pad is pinned to the bottom, so the page can bring the next field into view.
  const shown = useRef(key)
  useEffect(() => { if (follow && shown.current !== key) document.querySelector('.slot[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' }); shown.current = key }, [follow, key])
  const typed = useRef({ text: '', at: 0 })
  const pad = useRef<HTMLDivElement>(null)
  // A grade can change what stands above the form, a warning for example. The pad stays under the finger.
  const hold = (change: () => void) => {
    // Scrolling cannot make up for a title block that gets shorter near the top, so it keeps its height until the form closes.
    const title = pad.current!.closest('.page')?.querySelector<HTMLElement>('.title')
    if (title) title.style.minHeight = `${title.offsetHeight}px`
    const before = pad.current!.getBoundingClientRect().top
    flushSync(change)
    window.scrollBy(0, pad.current!.getBoundingClientRect().top - before)
  }
  const next = () => {
    if (slot.add) return setKey(slot.key.replace(/\d+$/, (n) => String(Number(n) + 1)))
    const free = slots.slice(slots.indexOf(slot) + 1).find((s) => s.value === undefined)
    if (free) setKey(free.key)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isField(e.target)) return
      if (e.key === 'Backspace') return hold(() => slot.set(undefined))
      if (!/^\d$/.test(e.key)) return
      // "1" followed quickly by a second digit means 10 to 15.
      const { text, at } = typed.current
      const joined = Date.now() - at < 900 ? text + e.key : e.key
      const value = Number(joined) <= 15 ? joined : e.key
      typed.current = { text: value, at: Date.now() }
      hold(() => slot.set(Number(value)))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  return <>
    <div className="slot-groups">{groups.map((g) => (
      <div key={g.label}><span className="hint">{g.label}</span>
        <div className="slots">{g.slots.map((s) => <SlotButton key={s.key} slot={s} group={g.label} active={s.key === slot.key} pick={() => setKey(s.key)} />)}</div>
      </div>
    ))}</div>
    <div ref={pad} className="pad" role="group" aria-label={`Punkte für ${slot.label}`}>
      {POINTS.map((n) => <button key={n} aria-pressed={slot.value === n} onClick={() => hold(() => { slot.set(n); next() })}>{n}</button>)}
    </div>
    <div className="slot-tools">
      {slot.value === undefined ? <p className="hint">{slot.add ? 'Tipp auf die Punkte für eine neue Note.' : 'Noch leer. Tipp auf die Punkte.'}</p> : <>
        {slot.setWeight && <label>Zählt <NativeSelect value={slot.weight} onChange={(e) => slot.setWeight!(Number(e.target.value))}>
          {WEIGHTS.map((w) => <NativeSelectOption key={w} value={w}>{decimal(w)}-fach</NativeSelectOption>)}
        </NativeSelect></label>}
        <Button variant="ghost" className="touch" onClick={() => hold(() => slot.set(undefined))}>Löschen</Button>
      </>}
    </div>
  </>
}

function SlotButton({ slot: s, group, active, pick }: { slot: Slot; group: string; active: boolean; pick: () => void }) {
  return (
    <button className="slot" aria-pressed={active} aria-label={s.add ? `${group}: neue Note` : `${s.label}: ${s.value ?? 'leer'}`} onClick={pick}>
      {s.value ?? (s.add ? '+' : '–')}{s.weight !== undefined && s.weight !== 1 && <small>×{decimal(s.weight)}</small>}
    </button>
  )
}
