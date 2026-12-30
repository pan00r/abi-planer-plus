import type { Explanation } from './types'

/** N1. Grade in tenths (21 = 2,1), or null below 300 points. */
export const gradeTenths = (points: number): number | null =>
  points < 300 ? null : Math.max(10, Math.floor((1020 - points) / 18))
export const minPointsFor = (tenths: number) => Math.max(300, 1003 - 18 * tenths)
export const formatGrade = (tenths: number) => `${Math.floor(tenths / 10)},${tenths % 10}`

export function explainGrade(blockI: number, blockII: number): Explanation {
  const total = blockI + blockII
  const t = gradeTenths(total)
  const notes: string[] = []
  if (t !== null && t > 10) {
    const next = minPointsFor(t - 1)
    notes.push(`Ab ${next} Punkten wäre es ${formatGrade(t - 1)}. Dafür fehlen ${next - total}.`)
  }
  return {
    title: 'Abiturnote',
    steps: [
      { label: 'Block I, Halbjahre', value: `${blockI} von 600` },
      { label: 'Block II, Prüfungen', value: `${blockII} von 300` },
      { label: 'Gesamtpunktzahl', value: `${total} von 900` },
      { label: 'Abiturnote', value: t === null ? 'unter 300 Punkten, nicht bestanden' : formatGrade(t) },
    ],
    formula: '17/3 − Punkte ÷ 180, nach einer Dezimalstelle abgeschnitten',
    ruleIds: ['N1', 'E1'],
    notes,
  }
}
