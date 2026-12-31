export type Mood = 'ruhig' | 'sorge' | 'jubel'
const ink = { stroke: 'var(--marker-ink)', strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const

const FACE: Record<Mood, React.ReactNode> = {
  ruhig: <><circle cx="50" cy="54" r="4" fill="var(--marker-ink)" /><circle cx="70" cy="54" r="4" fill="var(--marker-ink)" /><path d="M53 66c4 4 10 4 14 0" {...ink} /></>,
  sorge: <><circle cx="50" cy="57" r="4" fill="var(--marker-ink)" /><circle cx="70" cy="57" r="4" fill="var(--marker-ink)" /><path d="M43 48l9-4M77 48l-9-4M53 72c4-5 10-5 14 0" {...ink} /></>,
  jubel: <><path d="M45 55c2-5 8-5 10 0M65 55c2-5 8-5 10 0" {...ink} /><path d="M51 64h18c0 7-4 11-9 11s-9-4-9-11z" fill="var(--marker-ink)" /></>,
}
const ARMS: Record<Mood, string> = {
  ruhig: 'M34 68c-9 2-14 7-15 15M86 68c9 2 14 7 15 15',
  sorge: 'M34 70c-10-1-12-10-5-17M86 70c10-1 12-10 5-17',
  jubel: 'M34 66c-10-3-16-12-17-23M86 66c10-3 16-12 17-23',
}

/** The Textmarker. In the logo it stays small and calm, moods are for moments that matter. */
export function Marker({ mood = 'ruhig', size = 96 }: { mood?: Mood; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 140" aria-hidden="true" className="marker" data-mood={mood}>
      <path d="M14 131c22-3 60 2 92-2" stroke="var(--marker)" strokeWidth="13" strokeLinecap="round" fill="none" />
      <g transform="rotate(5 60 70)">
        <path d="M49 108h22l-3 17-15 5z" {...ink} style={{ fill: 'var(--marker)' }} />
        <path d="M42 92h36l-5 17H47z" {...ink} style={{ fill: 'var(--marker-ink)' }} />
        <rect x="33" y="12" width="54" height="82" rx="15" {...ink} style={{ fill: 'var(--marker)' }} />
        <path d="M34 32h52" {...ink} />
        <path d="M43 22h9" {...ink} stroke="#fff" />
        <path d={ARMS[mood]} {...ink} stroke="currentColor" />
        {FACE[mood]}
      </g>
    </svg>
  )
}
