import { useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import type { StudentData } from '@/rules'
import { parse, serialize, type Backup } from '../backup'
import { read, write } from '../storage'

const LAST_BACKUP = 'abi-planer:backup-at'
const day = (iso: string) => new Date(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })

export function Einstellungen({ data, restore, reset }: { data: StudentData; restore: (data: StudentData) => void; reset: () => void }) {
  const [last, setLast] = useState(() => read(LAST_BACKUP))
  const [found, setFound] = useState<Backup | null>(null)
  const [deleting, setDeleting] = useState(false)
  const save = async () => {
    if (!(await saveFile(serialize(data)))) return
    const now = new Date().toISOString()
    write(LAST_BACKUP, now)
    setLast(now)
  }
  return <>
    <div className="title">
      <h1>Einstellungen</h1>
      <p className="sum">Deine Noten liegen nur auf diesem Gerät. Niemand sonst kann sie sehen, aber auch niemand für dich wiederherstellen.</p>
    </div>
    <section>
      <h2>Sicherung</h2>
      <p>Speichere ab und zu eine Datei mit allen Noten. Damit ziehst du auch auf ein anderes Gerät um.</p>
      <p className="hint">{last ? `Letzte Sicherung: ${day(last)}.` : 'Du hast noch keine Sicherung.'}</p>
      <div className="actions">
        <Button className="primary" onClick={save}>Sicherung speichern</Button>
        <RestoreButton restore={(_, backup) => { setDeleting(false); setFound(backup) }}>Sicherung laden</RestoreButton>
      </div>
      {found && <Confirm text={`Sicherung${found.savedAt ? ` vom ${day(found.savedAt)}` : ''} mit ${found.data.plan.courses.length} Fächern. Sie ersetzt alles, was jetzt eingetragen ist.`} yes="Ersetzen" confirm={() => restore(found.data)} cancel={() => setFound(null)} />}
    </section>
    <section>
      <h2>Als App nutzen</h2>
      <p>Auf dem iPad und iPhone: In Safari auf „Teilen“ tippen, dann auf „Zum Home-Bildschirm“. Am Laptop bietet der Browser das Installieren in der Adresszeile an. Danach geht die App auch ohne Internet.</p>
      <p className="hint">Safari kann Daten von Seiten löschen, die du lange nicht öffnest. Auf dem Home-Bildschirm passiert das nicht. Die App dort beginnt leer: Speichere vorher eine Sicherung und lade sie danach in der App.</p>
    </section>
    <section>
      <h2>Von vorn anfangen</h2>
      <p>Löscht alle Fächer und Noten auf diesem Gerät.</p>
      {deleting
        ? <Confirm text="Wirklich alles löschen? Ohne Sicherung sind deine Noten weg." yes="Alles löschen" confirm={reset} cancel={() => setDeleting(false)} />
        : <div className="actions"><Button variant="ghost" className="touch danger" onClick={() => { setFound(null); setDeleting(true) }}>Alles löschen …</Button></div>}
    </section>
  </>
}

function Confirm({ text, yes, confirm, cancel }: { text: string; yes: string; confirm: () => void; cancel: () => void }) {
  return (
    <div className="confirm" role="alertdialog" aria-label={text}>
      <p>{text}</p>
      <div className="actions">
        <Button variant="ghost" className="touch danger" onClick={confirm}>{yes}</Button>
        <Button variant="ghost" className="touch" autoFocus onClick={cancel}>Abbrechen</Button>
      </div>
    </div>
  )
}

export function RestoreButton({ restore, children }: { restore: (data: StudentData, backup: Backup) => void; children: ReactNode }) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const read = async (file?: File) => {
    if (!file) return
    setError('')
    try { const backup = parse(await file.text()); restore(backup.data, backup) } catch (e) { setError((e as Error).message) }
  }
  return <>
    <Button variant="ghost" className="touch" onClick={() => input.current!.click()}>{children}</Button>
    <input ref={input} type="file" accept=".json,application/json" hidden onChange={(e) => { void read(e.target.files?.[0]); e.target.value = '' }} />
    {error && <p className="missing" role="alert">{error}</p>}
  </>
}

/** True once the file has been handed over. */
export async function saveFile(text: string): Promise<boolean> {
  const file = new File([text], `abi-planer-${new Date().toLocaleDateString('sv-SE')}.json`, { type: 'application/json' })
  // From the home screen an iPad cannot download, but it can share to "Dateien".
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true } catch (e) { if ((e as Error).name === 'AbortError') return false }
  }
  const url = URL.createObjectURL(file)
  const link = Object.assign(document.createElement('a'), { href: url, download: file.name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return true
}
