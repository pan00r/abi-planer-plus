/** The same curve as --ease-out in index.css, for animations started from code. */
export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'

/** True when nothing may move: the action came from the keyboard, or the system asks for less motion. */
export const isCalm = (e?: { detail: number }) => e?.detail === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches
