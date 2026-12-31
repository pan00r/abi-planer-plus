import { ChevronDownIcon, MoonIcon, SunIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { Explanation } from '@/rules'
import { entryModel, type Slot, type SlotGroup } from './entry'
import { Marker } from './Marker'
import { COLUMNS, same, type CellRef, type Model, type Row } from './model'

const PAGES = ['Noten', 'Einbringung', 'Ziel', 'Fächer'] as const
const WEIGHTS = [0.5, 1, 1.5, 2, 3]
const decimal = (n: number) => String(n).replace('.', ',')

export function useMedia(query: string) {
  const list = useMemo(() => window.matchMedia(query), [query])
  return useSyncExternalStore((f) => { list.addEventListener('change', f); return () => list.removeEventListener('change', f) }, () => list.matches)
}

/** Header and navigation. The other pages follow once a design is chosen. */
export function Shell({ m, className, children }: { m: Model; className: string; children: ReactNode }) {
  const [page, setPage] = useState<(typeof PAGES)[number]>('Noten')
  return (
    <div className={`shell ${className}`}>
      <header className="top">
        <span className="brand"><Marker size={38} />Abi-Planer Plus</span>
        <nav aria-label="Bereiche">
          {PAGES.map((x) => <button key={x} aria-current={x === page ? 'page' : undefined} onClick={() => { setPage(x); m.select(null) }}>{x}</button>)}
        </nav>
        <Button variant="ghost" size="icon-lg" className="theme" onClick={m.toggleDark} aria-label={m.dark ? 'Heller Modus' : 'Dunkler Modus'}>
          {m.dark ? <SunIcon /> : <MoonIcon />}
        </Button>
      </header>
      {page === 'Noten' ? children : <main className="later"><h1>{page}</h1><p>Diese Seite baue ich in dem Stil, den du auswählst.</p></main>}
    </div>
  )
}

export function Steps({ e }: { e: Explanation }) {
  return (
    <div className="steps">
      <dl>{e.steps.map((s, i) => <div key={i}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl>
      <p>{e.formula}{e.ruleIds.length > 0 && ` (Regel ${e.ruleIds.join(', ')})`}</p>
      {e.notes?.map((n) => <p key={n}>{n}</p>)}
    </div>
  )
}

export function More({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Collapsible className="more">
      <CollapsibleTrigger className="more-trigger">{label}<ChevronDownIcon aria-hidden="true" /></CollapsibleTrigger>
      <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
  )
}

export function Details({ m }: { m: Model }) {
  return <>
    {m.p.gradeExplanation && m.grade !== null && <More label="Wie wird das berechnet?"><Steps e={m.p.gradeExplanation} /></More>}
    {m.checks.length > 0 && <More label="Alle Bedingungen">
      <ul className="checks">{m.checks.map((c) => <li key={c.id} data-ok={c.ok}><span>{c.label}</span><b>{c.actual}</b></li>)}</ul>
    </More>}
  </>
}

/** The Textmarker speaks up only when something is missing or wrong. */
export function Notice({ m, size = 92 }: { m: Model; size?: number }) {
  const { status } = m
  if (status.kind === 'ok') return null
  return (
    <div className="notice" data-kind={status.kind} role="status">
      <Marker mood={status.kind === 'warnung' ? 'sorge' : 'ruhig'} size={size} />
      {status.kind === 'offen'
        ? <div><b>Los geht’s!</b><p>{status.text}</p></div>
        : <div><b>So reicht es noch nicht.</b><ul>{status.reasons.slice(0, 3).map((r) => <li key={r}>{r}</li>)}</ul>{status.reasons.length > 3 && <p>Alle Gründe stehen unter „Alle Bedingungen“.</p>}</div>}
    </div>
  )
}

/** One result as a button. Each design styles it through the data attributes. */
export function ResultButton({ m, row, index, children }: { m: Model; row: Row; index: number; children?: ReactNode }) {
  const cell = row.cells[index]
  if (!cell) return <span className="res-none" aria-hidden="true" />
  return (
    <button
      className="res" data-kind={cell.kind} data-counts={cell.counts} data-col={COLUMNS[index]} aria-label={cell.label} aria-pressed={same(m.selected, cell.ref)}
      style={{ '--p': (cell.points ?? 0) / (cell.outOf ?? 15) } as React.CSSProperties}
      onClick={() => m.select(same(m.selected, cell.ref) ? null : cell.ref)}
    >{children}<span className="num">{cell.points ?? '+'}{cell.outOf && cell.points !== undefined && <small>/{cell.outOf}</small>}</span></button>
  )
}

function Slots({ groups, slot, pick }: { groups: SlotGroup[]; slot: Slot; pick: (key: string) => void }) {
  return <div className="slot-groups">{groups.map((g) => (
    <div key={g.label} className="slot-group"><span>{g.label}</span>
      <div>{g.slots.map((s) => (
        <button key={s.key} className="slot" aria-pressed={s.key === slot.key} aria-label={s.add ? `${g.label}: neue Note` : `${s.label}: ${s.value ?? 'leer'}`} onClick={() => pick(s.key)}>
          {s.value ?? (s.add ? '+' : '–')}{s.weight !== undefined && s.weight !== 1 && <small>×{decimal(s.weight)}</small>}
        </button>
      ))}</div>
    </div>
  ))}</div>
}

type PadKind = 'tasten' | 'skala'

/** All fields share one pad: pick a field, tap the points. "skala" can also be dragged. */
function Entry({ groups, pad }: { groups: SlotGroup[]; pad: PadKind }) {
  const slots = groups.flatMap((g) => g.slots)
  const [key, setKey] = useState(() => (slots.find((s) => s.value === undefined) ?? slots[0])!.key)
  const slot = slots.find((s) => s.key === key) ?? slots[0]!
  const typed = useRef({ text: '', at: 0 })
  const next = () => {
    if (slot.add) return setKey(slot.key.replace(/\d+$/, (n) => String(Number(n) + 1)))
    const free = slots.slice(slots.indexOf(slot) + 1).find((s) => s.value === undefined)
    if (free) setKey(free.key)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof Element && e.target.matches('input, select, textarea'))) return
      if (e.key === 'Backspace') return slot.set(undefined)
      if (!/^\d$/.test(e.key)) return
      // "1" followed quickly by a second digit means 10 to 15.
      const { text, at } = typed.current
      const joined = Date.now() - at < 900 ? text + e.key : e.key
      const value = Number(joined) <= 15 ? joined : e.key
      typed.current = { text: value, at: Date.now() }
      slot.set(Number(value))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  const drag = (e: React.PointerEvent) => {
    if (pad !== 'skala' || !e.buttons) return
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-points]')
    const points = Number(hit?.dataset.points)
    if (hit && points !== slot.value) slot.set(points)
  }
  return <>
    <Slots groups={groups} slot={slot} pick={setKey} />
    <div className={`pad ${pad}`} role="group" aria-label={`Punkte für ${slot.label}`}
      onPointerDown={drag} onPointerMove={drag} onPointerUp={() => pad === 'skala' && next()}>
      {Array.from({ length: 16 }, (_, i) => (pad === 'skala' ? i : 15 - i)).map((n) => (
        <button key={n} data-points={n} data-below={slot.value !== undefined && n <= slot.value} aria-pressed={slot.value === n} style={{ '--p': n / 15 } as React.CSSProperties}
          onClick={(e) => { if (pad === 'skala' && e.detail) return; slot.set(n); next() }}><span>{n}</span></button>
      ))}
    </div>
    {slot.value !== undefined && <div className="slot-tools">
      {slot.setWeight && <label>Zählt <NativeSelect value={slot.weight} onChange={(e) => slot.setWeight!(Number(e.target.value))}>
        {WEIGHTS.map((w) => <NativeSelectOption key={w} value={w}>{decimal(w)}-fach</NativeSelectOption>)}
      </NativeSelect></label>}
      <Button variant="ghost" className="touch" onClick={() => slot.set(undefined)}>Löschen</Button>
    </div>}
  </>
}

/** For forms inside the page: bring the whole form into view when it opens. */
const reveal = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })

export function EntryForm({ m, cell, pad = 'tasten', title, inPage }: { m: Model; cell: CellRef; pad?: PadKind; title?: ReactNode; inPage?: boolean }) {
  const model = entryModel(cell, m)
  const [modeId, setModeId] = useState(model.initialMode)
  const mode = model.modes.find((x) => x.id === modeId) ?? model.modes[0]!
  const why = [...m.examRows, ...m.otherRows].flatMap((r) => r.cells).find((c) => c && same(cell, c.ref))?.why
  return (
    <div className="entry" ref={inPage ? reveal : undefined}>
      <div className="entry-head">{title ?? <h2>{model.title}</h2>}<Button variant="ghost" className="touch" onClick={() => m.select(null)}>Fertig</Button></div>
      {model.modes.length > 1 && (
        <ToggleGroup className="modes" aria-label="Art der Eingabe" spacing={0} value={[mode.id]} onValueChange={(v) => v[0] && setModeId(String(v[0]))}>
          {model.modes.map((x) => <ToggleGroupItem key={x.id} value={x.id}>{x.label}</ToggleGroupItem>)}
        </ToggleGroup>
      )}
      <div className="entry-body"><Entry key={mode.id} groups={mode.groups} pad={pad} /></div>
      {mode.note && <p className="entry-note">{mode.note}</p>}
      {model.result && <div className="entry-result">
        <p>{model.result.label} <b>{model.result.points}</b> {model.result.suffix}</p>
        {why && <p className="entry-note">Zählt nicht. {why}</p>}
        <More label="Wie wird das berechnet?"><Steps e={model.result.explanation} /></More>
      </div>}
    </div>
  )
}
export const keyOf = (c: CellRef) => `${c.subject}:${c.col}`

export function EntryDrawer({ m }: { m: Model }) {
  // Keep the last cell so the content stays while the drawer slides out.
  const [last, setLast] = useState(m.selected)
  if (m.selected && m.selected !== last) setLast(m.selected)
  return (
    <Drawer open={m.selected !== null} onOpenChange={(open) => { if (!open) m.select(null) }} showSwipeHandle>
      <DrawerContent className="entry-drawer">
        {last && <EntryForm key={keyOf(last)} m={m} cell={last} title={<DrawerTitle>{entryModel(last, m).title}</DrawerTitle>} />}
      </DrawerContent>
    </Drawer>
  )
}
