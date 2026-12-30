import { RULES, type Explanation } from '../rules'
export function Explain({ e, open }: { e: Explanation; open?: boolean }) {
  return (
    <details className="explain" open={open}>
      <summary>Wie wird das berechnet?</summary>
      <dl>{e.steps.map((s, i) => <div key={i}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl>
      {e.formula && <p className="formula">{e.formula}</p>}
      {e.notes?.map((n) => <p key={n}>{n}</p>)}
      {e.ruleIds.map((id) => <p key={id} className="rule">{RULES[id]!.text} <cite>{RULES[id]!.source}</cite></p>)}
    </details>
  )
}
