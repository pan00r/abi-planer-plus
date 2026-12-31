import { MoonIcon, SunIcon } from 'lucide-react'
import { useCallback, useMemo, useState, type MouseEvent } from 'react'
import { Button } from '@/components/ui/button'
import { demo } from './demo'
import { Marker } from './Marker'
import { derive, type CellRef, type Model, type Update } from './model'
import { EASE_OUT, isCalm } from './motion'
import { Einbringung } from './pages/Einbringung'
import { Faecher } from './pages/Faecher'
import { Noten } from './pages/Noten'
import { Ziel } from './pages/Ziel'
import { useTheme } from './theme'

const PAGES = [
  { name: 'Noten', View: Noten },
  { name: 'Einbringung', View: Einbringung },
  { name: 'Ziel', View: Ziel },
  { name: 'Fächer', View: Faecher },
] as const
const HOME = PAGES[0]

export function App() {
  const [data, setData] = useState(demo)
  const [selected, select] = useState<CellRef | null>(null)
  const [page, setPage] = useState<(typeof PAGES)[number]>(HOME)
  const theme = useTheme()
  const update = useCallback<Update>((change) => setData((d) => { const next = structuredClone(d); change(next); return next }), [])
  const derived = useMemo(() => derive(data), [data])
  const m: Model = { ...derived, data, update, selected, select }
  const open = (next: typeof page, e: MouseEvent<HTMLElement>) => {
    if (next !== page && next !== HOME && !isCalm(e)) slideUnderline(e.currentTarget)
    setPage(next); select(null); window.scrollTo(0, 0)
  }

  return <>
    <header className="top">
      {/* The name is the way back to the grades, the start page. */}
      <button className="brand" aria-current={page === HOME ? 'page' : undefined} onClick={(e) => open(HOME, e)}><Marker size={38} />Abi-Planer Plus</button>
      <nav aria-label="Bereiche">
        {PAGES.slice(1).map((x) => <button key={x.name} aria-current={x === page ? 'page' : undefined} onClick={(e) => open(x, e)}>{x.name}</button>)}
      </nav>
      <Button variant="ghost" size="icon-lg" className="theme" onClick={theme.toggle} aria-label={theme.dark ? 'Heller Modus' : 'Dunkler Modus'}>
        {theme.dark ? <SunIcon /> : <MoonIcon />}
      </Button>
    </header>
    <main className="sheet">
      <div key={page.name} className="page"><page.View m={m} /></div>
      <p className="foot">Beispieldaten, Änderungen werden noch nicht gespeichert. Ohne Gewähr. Verbindlich ist die Auskunft deiner Schule.</p>
    </main>
  </>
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
