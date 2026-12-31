import { useDeferredValue, useMemo, useState } from 'react'
import { formatGrade, target } from '@/rules'
import { COLUMNS, type Model } from './model'
import { Marker } from './Marker'
import { Details, EntryDrawer, EntryForm, keyOf, Notice, ResultButton, Shell, useMedia } from './shared'
import './kompass.css'

const WORST = 40, BEST = 10
const place = (tenths: number) => `${((WORST - tenths) / (WORST - BEST)) * 100}%`
const TICKS = Array.from({ length: WORST - BEST + 1 }, (_, i) => WORST - i)

/** The way from 4,0 to 1,0. You see where you stand and pull the goal to where you want to be. */
export function Kompass({ m }: { m: Model }) {
  const docked = useMedia('(min-width: 700px)')
  const rows = [...m.examRows, ...m.otherRows]
  return (
    <Shell m={m} className="kompass">
      <main>
        {m.grade === null ? <Notice m={m} size={120} /> : <Scale m={m} grade={m.grade} />}
        <div className="c-grid" style={{ '--n': rows.length } as React.CSSProperties}>
          <span />{COLUMNS.map((c) => <span key={c} className="c-term">{c}</span>)}
          {rows.map((r) => (
            <div key={r.id} className="c-subject" role="group" aria-label={r.name} data-exam={!!r.exam} data-active={m.selected?.subject === r.id}>
              <span className="c-name" title={r.name}><abbr title={r.name}>{r.short}</abbr><span>{r.name}</span></span>
              {COLUMNS.map((c, i) => <ResultButton key={c} m={m} row={r} index={i} />)}
            </div>
          ))}
        </div>
        {docked && m.selected
          ? <div className="c-dock"><EntryForm key={keyOf(m.selected)} m={m} cell={m.selected} pad="skala" inPage /></div>
          : <div className="c-below">
              <p>Je kräftiger das Feld, desto mehr Punkte. Blasse Zahlen zählen nicht, gestrichelt heißt Prognose.</p>
              <Details m={m} />
            </div>}
      </main>
      {!docked && <EntryDrawer m={m} />}
    </Shell>
  )
}

function Scale({ m, grade }: { m: Model; grade: number }) {
  const [goal, setGoal] = useState(() => Math.max(BEST, grade - 3))
  const settled = useDeferredValue(goal)
  const need = useMemo(() => target(m.data, settled), [m.data, settled])
  const reached = goal >= grade
  return (
    <section className="c-scale" aria-label="Deine Note und dein Ziel">
      <div className="c-track">
        <div className="c-now" style={{ left: place(grade) }}><span>Du stehst bei</span><strong>{formatGrade(grade)}</strong></div>
        {!reached && <i className="c-way" style={{ left: place(grade), right: `calc(100% - ${place(goal)})` }} />}
        {TICKS.map((t) => <i key={t} className="c-tick" data-size={t % 10 === 0 ? 'l' : t % 5 === 0 ? 'm' : 's'} style={{ left: place(t) }}>{t % 5 === 0 && <span>{formatGrade(t)}</span>}</i>)}
        <i className="c-pin" style={{ left: place(grade) }} />
        <input type="range" min={0} max={WORST - BEST} value={WORST - goal} aria-label="Dein Ziel" aria-valuetext={formatGrade(goal)} onChange={(e) => setGoal(WORST - Number(e.target.value))} />
      </div>
      {!m.selected && <div className="c-need">
        {reached
          ? <><Marker mood="jubel" size={72} /><p><b>{formatGrade(goal)} hast du nach deiner Prognose schon.</b><br />Zieh das Ziel weiter nach rechts.</p></>
          : need && <>
              <p><span>Dein Ziel</span><b className="c-goal">{formatGrade(goal)}</b></p>
              <p><span>Es fehlen</span><b>{need.missing} Punkte</b></p>
              <p><span>In allem, was offen ist</span><b>{need.everywhere.level === null ? 'nicht mehr möglich' : `überall ${need.everywhere.level} Punkte`}</b></p>
              <p><span>Nur mit den Prüfungen</span><b>{need.examsOnly.level === null ? 'allein nicht möglich' : `je ${need.examsOnly.level} Punkte`}</b></p>
            </>}
      </div>}
    </section>
  )
}
