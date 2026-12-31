import { useEffect, useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { formatGrade } from '@/rules'
import { EntryForm } from '../EntryForm'
import { COLUMNS, EXAM_FORM, keyOf, same, type CellView, type Model, type Row } from '../model'
import { EASE_OUT, isCalm } from '../motion'
import { Explain, Leader, More, Notice, Points, TableHead } from '../parts'

export function Noten({ m }: { m: Model }) {
  const { p, grade, status, checks } = m
  const cells = [...m.examRows, ...m.otherRows].flatMap((r) => r.cells)
  const open = cells.some((c) => c && (c.kind === 'leer' || c.kind === 'vorlaeufig'))
  useEffect(() => { if (grade === null) stamped = false }, [grade])
  const title = useRef<HTMLDivElement>(null)
  // Held by the entry form while you type, see EntryForm.tsx.
  useLayoutEffect(() => { if (!m.selected) title.current!.style.minHeight = '' }, [m.selected])
  return <>
    <div ref={title} className="title">
      <h1>{grade === null ? 'Noch keine Abiturnote' : 'Deine Abiturnote, Stand jetzt'}</h1>
      {grade !== null && <>
        <p className="figure">{formatGrade(grade)}</p>
        <Seal />
        <p className="sum">{p.total} von 900 Punkten{status.kind === 'ok' && <><br />{status.text}</>}</p>
        {open && <p className="hint">Was noch offen ist, rechnen wir mit deinem bisherigen Schnitt.</p>}
      </>}
      <Notice m={m} />
    </div>
    <TableHead columns={COLUMNS} now={m.now} hint="Tipp auf ein Feld, um Noten einzutragen." />
    <Section m={m} title="Abiturfächer" rows={m.examRows} />
    <Section m={m} title="Weitere Fächer" rows={m.otherRows} />
    {cells.some((c) => c?.kind === 'vorlaeufig') && <p className="foot">Dünn gedruckt: Hier fehlen noch Einzelnoten.</p>}
    {p.gradeExplanation && grade !== null && <Explain e={p.gradeExplanation} />}
    {checks.length > 0 && <More label="Alle Bedingungen">
      <ul className="checks">{checks.map((c) => <li key={c.id} data-ok={c.ok}><span>{c.label}</span><b>{c.actual}</b></li>)}</ul>
    </More>}
  </>
}

function Section({ m, title, rows }: { m: Model; title: string; rows: Row[] }) {
  return (
    <section>
      <h2>{title}</h2>
      {rows.map((r) => (
        <div key={r.id} role="group" aria-label={r.name}>
          <div className="row">
            <Leader name={r.name} note={r.exam && `${r.leistungsfach ? 'Leistungsfach, ' : ''}${EXAM_FORM[r.exam]}`} />
            {r.cells.map((c, i) => c ? <ResultButton key={i} m={m} cell={c} now={i === m.now} /> : <span key={i} />)}
          </div>
          {/* The box stays while you move along one subject, so it unfolds only once. */}
          {m.selected?.subject === r.id && <div className="entry"><EntryForm key={keyOf(m.selected)} m={m} cell={m.selected} /></div>}
        </div>
      ))}
    </section>
  )
}

function ResultButton({ m, cell, now }: { m: Model; cell: CellView; now: boolean }) {
  const open = same(m.selected, cell.ref)
  const toggle = (e: React.MouseEvent<HTMLElement>) => {
    const button = e.currentTarget
    const before = button.getBoundingClientRect().top
    flushSync(() => m.select(open ? null : cell.ref))
    // A form that closes further up must not pull the tapped row away from under the finger.
    window.scrollBy(0, button.getBoundingClientRect().top - before)
    if (!open) document.querySelector('.entry')?.scrollIntoView({ block: 'nearest', behavior: isCalm(e) ? 'auto' : 'smooth' })
  }
  return (
    <button id={keyOf(cell.ref)} className="res" data-kind={cell.kind} data-due={cell.due || undefined} data-now={now || undefined} aria-label={cell.label} aria-expanded={open} onClick={toggle}>
      <Points {...cell} />
    </button>
  )
}

/** Whether the seal has already come down. It does so once per visit, and again when a failed condition is met. */
let stamped = false

function Seal() {
  const ref = useRef<SVGSVGElement>(null)
  useLayoutEffect(() => {
    const seal = ref.current!
    if (stamped || isCalm()) { stamped = true; return }
    // Grades are entered further down, so it waits until you can see it.
    seal.style.opacity = '0'
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry!.isIntersecting) return
      observer.disconnect()
      stamped = true
      seal.style.opacity = ''
      seal.animate(
        [{ opacity: 0, transform: 'rotate(-4deg) scale(1.35)' }, { opacity: 0.7, transform: 'rotate(-11deg) scale(1)' }],
        { duration: 320, delay: 180, easing: EASE_OUT, fill: 'backwards' },
      )
    }, { threshold: 0.6 })
    observer.observe(seal)
    return () => { observer.disconnect(); seal.style.opacity = '' }
  }, [])
  return (
    <svg ref={ref} className="seal" viewBox="0 0 140 140" role="img" aria-label="Alle Bedingungen erfüllt">
      <defs><path id="seal-path" d="M70 70m-49 0a49 49 0 1 1 98 0a49 49 0 1 1-98 0" /></defs>
      <circle cx="70" cy="70" r="66" /><circle cx="70" cy="70" r="37" />
      <text><textPath href="#seal-path" textLength="300">Alle Bedingungen erfüllt ✻ Stand jetzt ✻</textPath></text>
      <path d="M54 71l12 12 22-26" />
    </svg>
  )
}
