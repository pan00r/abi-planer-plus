import { useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'

const root = document.documentElement

/** The class is set in index.html before the first paint. This only switches it and remembers the choice. */
export function useTheme() {
  const [dark, setDark] = useState(() => root.classList.contains('dark'))
  const toggle = (e: MouseEvent) => {
    const change = () => {
      root.classList.toggle('dark', !dark)
      // The status bar takes the colour of the desk.
      document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = dark ? '#dfe4e2' : '#0e1110'
      flushSync(() => setDark(!dark))
    }
    // The whole page fades at once. Without support, or with the keyboard, it switches directly.
    // Single elements must not fade on their own meanwhile, or they lag behind the page.
    root.dataset.switching = ''
    const done = () => { delete root.dataset.switching }
    if (e.detail > 0 && 'startViewTransition' in document) document.startViewTransition(change).finished.finally(done)
    else { change(); requestAnimationFrame(() => requestAnimationFrame(done)) }
    try { localStorage.setItem('theme', dark ? 'light' : 'dark') } catch { /* private mode: the choice lasts until reload */ }
  }
  return { dark, toggle }
}
