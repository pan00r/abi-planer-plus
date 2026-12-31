import './shared.css'
import './picker.css'
import { StrictMode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { StudentData } from '@/rules'
import { demo } from '../../src/app/demo'
import { Heft } from './Heft'
import { Karten } from './Karten'
import { Kompass } from './Kompass'
import { derive, type CellRef, type Model, type Update } from './model'
import { useMedia } from './shared'
import { Zeugnis } from './Zeugnis'

const VARIANTS = [
  { id: 'heft', name: 'Heft', View: Heft }, { id: 'zeugnis', name: 'Zeugnis', View: Zeugnis },
  { id: 'karten', name: 'Karten', View: Karten }, { id: 'kompass', name: 'Kompass', View: Kompass },
] as const

const EXAMPLES: { name: string; data: StudentData }[] = [
  { name: 'Normal', data: demo },
  { name: 'Reicht nicht', data: { ...demo, exams: { deutsch: { forecast: 3 }, mathematik: { forecast: 0 }, biologie: { forecast: 2 } } } },
  { name: 'Ganz neu', data: { ...demo, entries: {}, seminar: {} } },
]

const params = new URLSearchParams(location.search)
const startIndex = (key: string, length: number) => { const n = Number(params.get(key)); return n >= 1 && n <= length ? n - 1 : 0 }
const remember = (key: string, value: string) => { const url = new URL(location.href); url.searchParams.set(key, value); history.replaceState(null, '', url) }

function Harness() {
  const [current, setCurrent] = useState(() => startIndex('v', VARIANTS.length))
  const [example, setExample] = useState(() => startIndex('e', EXAMPLES.length))
  const [data, setData] = useState(() => EXAMPLES[example]!.data)
  const [selected, select] = useState<CellRef | null>(null)
  const [dark, setDark] = useState(() => params.has('dark') ? params.get('dark') === '1' : matchMedia('(prefers-color-scheme: dark)').matches)
  const update = useCallback<Update>((change) => setData((d) => { const next = structuredClone(d); change(next); return next }), [])
  const derived = useMemo(() => derive(data), [data])
  const { id, View } = VARIANTS[current]!

  useLayoutEffect(() => {
    document.documentElement.dataset.variant = id
    document.documentElement.classList.toggle('dark', dark)
  }, [id, dark])

  const go = (i: number) => { setCurrent(i); select(null); remember('v', String(i + 1)); scrollTo(0, 0) }
  const m: Model = { ...derived, data, update, selected, select, dark, toggleDark: () => { setDark(!dark); remember('dark', dark ? '0' : '1') } }
  const narrow = useMedia(id === 'kompass' ? '(max-width: 699px)' : '(max-width: 999px)')
  const covered = selected !== null && (id === 'karten' || (narrow && id !== 'zeugnis'))
  const nextExample = () => { const i = (example + 1) % EXAMPLES.length; setExample(i); setData(EXAMPLES[i]!.data); select(null); remember('e', String(i + 1)) }
  return <>
    <View key={`${id}${example}`} m={m} />
    <nav className="proto-picker proto-example" aria-label="Beispieldaten" data-position={covered ? 'top' : undefined}>
      <button className="proto-picker-item" onClick={nextExample}>Beispiel: {EXAMPLES[example]!.name}</button>
    </nav>
    <Picker current={current} go={go} top={covered} busy={selected !== null} />
  </>
}

function Picker({ current, go, top, busy }: { current: number; go: (i: number) => void; top: boolean; busy: boolean }) {
  const nav = useRef<HTMLElement>(null)
  const highlight = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const move = () => {
      const el = nav.current!.querySelectorAll<HTMLElement>('.proto-picker-item')[current]!
      highlight.current!.style.width = `${el.offsetWidth}px`
      highlight.current!.style.transform = `translateX(${el.offsetLeft}px)`
    }
    move()
    window.addEventListener('resize', move)
    return () => window.removeEventListener('resize', move)
  }, [current])
  useEffect(() => { requestAnimationFrame(() => requestAnimationFrame(() => nav.current?.setAttribute('data-ready', ''))) }, [])
  useEffect(() => {
    // While a result is open, digits belong to the grade entry.
    const onKey = (e: KeyboardEvent) => {
      if (busy || e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof Element && e.target.matches('input, textarea, select'))) return
      const n = Number(e.key)
      if (n >= 1 && n <= VARIANTS.length) go(n - 1)
      else if (e.key === 'ArrowRight') go((current + 1) % VARIANTS.length)
      else if (e.key === 'ArrowLeft') go((current - 1 + VARIANTS.length) % VARIANTS.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  return (
    <nav ref={nav} className="proto-picker" aria-label="Prototype variants" data-position={top ? 'top' : undefined}>
      <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
      {VARIANTS.map((v, i) => <button key={v.id} className="proto-picker-item" data-active={i === current ? '' : undefined} aria-current={i === current ? 'true' : undefined} onClick={() => go(i)}>{v.name}</button>)}
    </nav>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><Harness /></StrictMode>)
