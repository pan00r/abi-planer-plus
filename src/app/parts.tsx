import { ChevronDownIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { RULES, type Explanation } from '@/rules'
import { Marker } from './Marker'
import type { CellView, Model } from './model'

/** Name on the left, then the dotted line that leads the eye to the numbers. */
export function Leader({ name, note }: { name: string; note?: string }) {
  return <span className="leader"><span>{name}</span>{note && <small>{note}</small>}</span>
}

export function TableHead({ columns, hint, now }: { columns: readonly string[]; hint?: string; now?: number }) {
  return <div className="row head"><span>{hint}</span>{columns.map((c, i) => <span key={c} aria-hidden="true" data-now={i === now || undefined}>{c}</span>)}</div>
}

/** Points as they look everywhere: bold is complete, light still lacks grades. Empty is a plus where a result is due, else a dash. */
export function Points({ points, outOf, due }: Partial<Pick<CellView, 'points' | 'outOf' | 'due'>>) {
  return <span className="num">{points ?? (due ? '+' : '–')}{outOf && points !== undefined && <small>/{outOf}</small>}</span>
}

export function More({ label, open, children }: { label: string; open?: boolean; children: ReactNode }) {
  return (
    <Collapsible defaultOpen={open}>
      <CollapsibleTrigger className="more">{label}<ChevronDownIcon aria-hidden="true" /></CollapsibleTrigger>
      <CollapsibleContent className="panel">{children}</CollapsibleContent>
    </Collapsible>
  )
}

/** "Wie wird das berechnet?" for any calculated number. */
export function Explain({ e }: { e: Explanation }) {
  return (
    <More label="Wie wird das berechnet?">
      <div className="steps">
        <dl>{e.steps.map((s, i) => <div key={i}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl>
        <p><b>{e.formula}</b></p>
        {e.notes?.map((n) => <p key={n}>{n}</p>)}
        {e.ruleIds.map((id) => <p key={id} className="rule">{RULES[id]!.text} <cite>{RULES[id]!.source}</cite></p>)}
      </div>
    </More>
  )
}

/** The Textmarker speaks up here only when something is missing or wrong. On the Ziel page it judges the target. `here`: already on the page that fixes it. */
export function Notice({ m, here }: { m: Model; here?: boolean }) {
  const { status } = m
  const target = status.kind === 'warnung' && !here ? status.target : null
  if (status.kind === 'ok') return null
  return (
    <div className="notice" data-kind={status.kind} role="status">
      <Marker mood={status.kind === 'warnung' ? 'sorge' : 'ruhig'} size={104} />
      {status.kind === 'offen'
        ? <div><b>Los geht’s!</b><p>{status.text}</p></div>
        : <div>
            <b>So reicht es noch nicht.</b>
            <ul>{status.reasons.slice(0, 3).map((r) => <li key={r}>{r}</li>)}</ul>
            {status.reasons.length > 3 && <p>Und {status.reasons.length - 3} weitere.</p>}
            {target && <Button variant="ghost" className="touch" onClick={() => m.openPlan(target)}>Fächer ändern</Button>}
          </div>}
    </div>
  )
}
