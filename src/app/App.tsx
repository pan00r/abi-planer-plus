import { MoonIcon, SunIcon } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { demo } from './demo'
import { Marker } from './Marker'
import { derive, type CellRef, type Model, type Update } from './model'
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

export function App() {
  const [data, setData] = useState(demo)
  const [selected, select] = useState<CellRef | null>(null)
  const [page, setPage] = useState<(typeof PAGES)[number]>(PAGES[0])
  const theme = useTheme()
  const update = useCallback<Update>((change) => setData((d) => { const next = structuredClone(d); change(next); return next }), [])
  const derived = useMemo(() => derive(data), [data])
  const m: Model = { ...derived, data, update, selected, select }
  const open = (next: typeof page) => { setPage(next); select(null); window.scrollTo(0, 0) }

  return <>
    <header className="top">
      <span className="brand"><Marker size={38} />Abi-Planer Plus</span>
      <nav aria-label="Bereiche">
        {PAGES.map((x) => <button key={x.name} aria-current={x === page ? 'page' : undefined} onClick={() => open(x)}>{x.name}</button>)}
      </nav>
      <Button variant="ghost" size="icon-lg" className="theme" onClick={theme.toggle} aria-label={theme.dark ? 'Heller Modus' : 'Dunkler Modus'}>
        {theme.dark ? <SunIcon /> : <MoonIcon />}
      </Button>
    </header>
    <main className="sheet">
      <page.View m={m} />
      <p className="foot">Beispieldaten, Änderungen werden noch nicht gespeichert. Ohne Gewähr. Verbindlich ist die Auskunft deiner Schule.</p>
    </main>
  </>
}
