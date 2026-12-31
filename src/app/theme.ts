import { useState } from 'react'

const root = document.documentElement

/** The class is set in index.html before the first paint. This only switches it and remembers the choice. */
export function useTheme() {
  const [dark, setDark] = useState(() => root.classList.contains('dark'))
  const toggle = () => {
    root.classList.toggle('dark', !dark)
    setDark(!dark)
    try { localStorage.setItem('theme', dark ? 'light' : 'dark') } catch { /* private mode: the choice lasts until reload */ }
  }
  return { dark, toggle }
}
