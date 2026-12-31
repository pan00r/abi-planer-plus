import type { StudentData } from '@/rules'
import { parse, serialize } from './backup'

export type Loaded =
  | { kind: 'empty' }
  | { kind: 'data'; data: StudentData }
  /** Something is stored but cannot be read. It is never overwritten without asking. */
  | { kind: 'broken'; raw: string }

/** The one place that knows where the data lives. Sync would be another implementation of this. */
export interface Store {
  load(): Loaded
  /** False if the device refuses, for example without free space or in private mode. */
  save(data: StudentData): boolean
  clear(): void
  /** Calls back when another tab has changed the data. */
  watch(changed: () => void): () => void
}

const KEY = 'abi-planer:data'

export const deviceStore: Store = {
  load() {
    const raw = read(KEY)
    if (raw === null) return { kind: 'empty' }
    try { return { kind: 'data', data: parse(raw).data } } catch { return { kind: 'broken', raw } }
  },
  save: (data) => write(KEY, serialize(data)),
  clear: () => write(KEY, null),
  watch(changed) {
    const on = (e: StorageEvent) => { if (e.key === KEY || e.key === null) changed() }
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  },
}

/** Small values that are not worth a backup. */
export function read(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
export function write(key: string, value: string | null): boolean {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
    return true
  } catch { return false }
}
