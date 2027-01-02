import { MoonIcon, SettingsIcon, SunIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import type { StudentData } from '@/rules'
import { demo } from './demo'
import { Marker } from './Marker'
import { derive, type CellRef, type Model, type PlanSection, type Update } from './model'
import { EASE_OUT, isCalm } from './motion'
import { Einbringung } from './pages/Einbringung'
import { Einstellungen, saveFile } from './pages/Einstellungen'
import { Faecher } from './pages/Faecher'
import { Noten } from './pages/Noten'
import { clearDraft, Setup } from './pages/Setup'
import { Ziel } from './pages/Ziel'
import { deviceStore as store } from './storage'
import { useTheme } from './theme'

const FAECHER = { name: 'Fächer', View: Faecher } as const
const PAGES = [
  { name: 'Noten', View: Noten },
  { name: 'Einbringung', View: Einbringung },
  { name: 'Ziel', View: Ziel },
  FAECHER,
] as const
const HOME = PAGES[0]
const SETTINGS = { name: 'Einstellungen', View: null } as const
type Page = (typeof PAGES)[number] | typeof SETTINGS

type Session = { kind: 'setup' } | { kind: 'demo' } | { kind: 'own'; data: StudentData } | { kind: 'broken'; raw: string }
function openSession(): Session {
  const loaded = store.load()
  return loaded.kind === 'empty' ? { kind: 'setup' } : loaded.kind === 'data' ? { kind: 'own', data: loaded.data } : loaded
}

/** What the student sees first: their grades, or the setup if there are none yet. */
export function App() {
  const [session, setSession] = useState(openSession)
  // Another tab has saved, restored or deleted something. The example and a running setup are left alone.
  useEffect(() => store.watch(() => setSession((s) => (s.kind === 'own' ? openSession() : s))), [])
  const start = (data: StudentData) => {
    store.save(data)
    clearDraft()
    // Asks the browser not to clear the data when space runs low.
    void navigator.storage?.persist?.().catch(() => {})
    setSession({ kind: 'own', data })
    window.scrollTo(0, 0)
  }
  const reset = () => { store.clear(); clearDraft(); setSession({ kind: 'setup' }); window.scrollTo(0, 0) }

  if (session.kind === 'setup') return <Shell><Setup done={start} showDemo={() => { setSession({ kind: 'demo' }); window.scrollTo(0, 0) }} /></Shell>
  if (session.kind === 'broken') return <Shell><Broken raw={session.raw} reset={reset} /></Shell>
  if (session.kind === 'demo') return <Planner key="demo" initial={demo} leaveDemo={() => { setSession({ kind: 'setup' }); window.scrollTo(0, 0) }} />
  return <Planner key="own" initial={session.data} restore={start} reset={reset} />
}

function Shell({ brand, nav, tools, children }: { brand?: ReactNode; nav?: ReactNode; tools?: ReactNode; children: ReactNode }) {
  const theme = useTheme()
  return <>
    <header className="top">
      {brand ?? <span className="brand"><Marker size={38} />Abi-Planer Plus</span>}
      {nav}
      <div className="tools">
        {tools}
        <Button variant="ghost" size="icon-lg" className="theme" onClick={theme.toggle} aria-label={theme.dark ? 'Heller Modus' : 'Dunkler Modus'}>
          {theme.dark ? <SunIcon /> : <MoonIcon />}
        </Button>
      </div>
    </header>
    <main className="sheet">{children}</main>
  </>
}

interface PlannerProps { initial: StudentData; leaveDemo?: () => void; restore?: (data: StudentData) => void; reset?: () => void }

function Planner({ initial, leaveDemo, restore, reset }: PlannerProps) {
  const [data, setData] = useState(initial)
  const [failed, setFailed] = useState(false)
  const [selected, select] = useState<CellRef | null>(null)
  const [page, setPage] = useState<Page>(HOME)
  // Set when a warning leads to the Fächer page, not when the navigation does.
  const [section, setSection] = useState<PlanSection>()
  // A restored backup or a change from another tab.
  const [source, setSource] = useState(initial)
  if (source !== initial) { setSource(initial); setData(initial); select(null) }
  const own = !leaveDemo
  useEffect(() => { if (own && data !== initial) setFailed(!store.save(data)) }, [own, data, initial])

  const update = useCallback<Update>((change) => setData((d) => { const next = structuredClone(d); change(next); return next }), [])
  const derived = useMemo(() => derive(data), [data])
  const open = (next: Page, e?: MouseEvent<HTMLElement>, section?: PlanSection) => {
    if (e && next !== page && next !== HOME && next !== SETTINGS && !isCalm(e)) slideUnderline(e.currentTarget)
    setPage(next); setSection(section); select(null); window.scrollTo(0, 0)
  }
  const m: Model = { ...derived, data, update, selected, select, openPlan: (s) => open(FAECHER, undefined, s) }

  return (
    <Shell
      // The name is the way back to the grades, the start page.
      brand={<button className="brand" aria-current={page === HOME ? 'page' : undefined} onClick={(e) => open(HOME, e)}><Marker size={38} />Abi-Planer Plus</button>}
      nav={<nav aria-label="Bereiche">
        {PAGES.slice(1).map((x) => <button key={x.name} aria-current={x === page ? 'page' : undefined} onClick={(e) => open(x, e)}>{x.name}</button>)}
      </nav>}
      tools={own && <Button variant="ghost" size="icon-lg" className="theme" aria-label="Einstellungen" aria-current={page === SETTINGS ? 'page' : undefined} onClick={(e) => open(SETTINGS, e)}><SettingsIcon /></Button>}
    >
      {leaveDemo && <div className="banner"><p>Das ist ein Beispiel. Probier alles aus, nichts wird gespeichert.</p><Button variant="ghost" className="touch" onClick={leaveDemo}>Eigene Noten eintragen</Button></div>}
      {failed && <div className="banner" role="alert"><p><b>Deine letzte Änderung ist nicht gespeichert.</b> Das Gerät lässt es nicht zu. Sichere deine Noten als Datei.</p><Button variant="ghost" className="touch" onClick={() => open(SETTINGS)}>Zur Sicherung</Button></div>}
      <div key={page.name} className="page">
        {page.View ? <page.View m={m} section={section} /> : <Einstellungen data={data} restore={(d) => { restore!(d); setPage(HOME) }} reset={reset!} />}
      </div>
      <p className="foot">Ohne Gewähr. Verbindlich ist die Auskunft deiner Schule.</p>
    </Shell>
  )
}

function Broken({ raw, reset }: { raw: string; reset: () => void }) {
  return (
    <div className="page setup">
      <div className="title">
        <Marker mood="sorge" size={120} />
        <h1>Deine Daten lassen sich nicht lesen</h1>
        <p className="sum">Es ist noch alles da, aber in einer Form, die diese Version nicht versteht. Lade die Seite neu. Hilft das nicht, sichere die Datei, bevor du neu anfängst.</p>
      </div>
      <div className="actions">
        <Button className="primary" onClick={() => location.reload()}>Neu laden</Button>
        <Button variant="ghost" className="touch" onClick={() => void saveFile(raw)}>Datei sichern</Button>
        <Button variant="ghost" className="touch danger" onClick={() => { if (confirm('Wirklich alles löschen und neu anfangen?')) reset() }}>Löschen und neu anfangen</Button>
      </div>
    </div>
  )
}

/** The line under the current page travels from the old name to the new one. */
function slideUnderline(to: HTMLElement) {
  const from = to.parentElement?.querySelector('[aria-current]')?.getBoundingClientRect()
  if (!from) return
  const { left, width } = to.getBoundingClientRect()
  // The line is as wide as the word, without the space beside it.
  const sides = 2 * parseFloat(getComputedStyle(to).paddingLeft)
  to.animate(
    [{ transform: `translateX(${from.left - left}px) scaleX(${(from.width - sides) / (width - sides)})` }, { transform: 'none' }],
    { pseudoElement: '::after', duration: 220, easing: EASE_OUT },
  )
}
