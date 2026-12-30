export type MascotKind = 'wolpertinger' | 'marker' | 'blatt'
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 3.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const body = { ...line, fill: 'var(--sheet)' }

/** Three directions to choose from. Drawn like pen on paper, with one highlighter accent. */
export function Mascot({ kind, size = 72 }: { kind: MascotKind; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" className="mascot">
      {kind === 'wolpertinger' && <>
        <path d="M22 66c-10-2-16-9-17-18 7 1 10 3 13 6-1-4-1-7 0-10 6 4 9 9 10 14M74 66c10-2 16-9 17-18-7 1-10 3-13 6 1-4 1-7 0-10-6 4-9 9-10 14" {...line} fill="var(--marker)" />
        <path d="M36 40C27 32 23 17 27 7c8 4 14 17 15 30M60 40c9-8 13-23 9-33-8 4-14 17-15 30" {...body} />
        <path d="M43 34c0-7-2-11-3-16M41 24l-5-4M53 34c0-7 2-11 3-16M55 24l5-4" {...line} />
        <path d="M48 34c16 0 26 11 26 27S64 88 48 88 22 77 22 61s10-27 26-27Z" {...body} />
        <circle cx="38" cy="58" r="3.2" fill="currentColor" /><circle cx="58" cy="58" r="3.2" fill="currentColor" />
        <path d="M45 66h6l-3 3.5zM48 70v3M48 73c-2 3-6 3-8 1M48 73c2 3 6 3 8 1" {...line} strokeWidth={2.8} />
      </>}
      {kind === 'marker' && <>
        <path d="M12 86h64" stroke="var(--marker)" strokeWidth="9" strokeLinecap="round" />
        <path d="M34 66h28l-5 11-14 5z" {...line} fill="var(--marker)" />
        <path d="M30 22c0-6 4-10 10-10h16c6 0 10 4 10 10v44H30z" {...body} />
        <path d="M30 27h36" {...line} />
        <circle cx="41" cy="43" r="3.2" fill="currentColor" /><circle cx="55" cy="43" r="3.2" fill="currentColor" />
        <path d="M43 52c3 4 7 4 10 0M30 48c-7 0-11 4-12 10M66 48c7-1 10-6 11-12" {...line} />
      </>}
      {kind === 'blatt' && <>
        <path d="M24 12h34l16 16v50c0 4-3 7-7 7H24c-4 0-7-3-7-7V19c0-4 3-7 7-7z" {...body} />
        <path d="M58 12v16h16" {...line} fill="var(--marker)" />
        <circle cx="36" cy="46" r="3.2" fill="currentColor" /><circle cx="55" cy="46" r="3.2" fill="currentColor" />
        <path d="M39 55c4 5 9 5 13 0M28 71h35" {...line} /><path d="M30 85v6M60 85v6M17 56l-8 6M74 56l8-7" {...line} />
      </>}
    </svg>
  )
}
