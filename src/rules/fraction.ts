/** Exact fractions, so that no result ever depends on floating point. */
export interface Fraction {
  n: number
  d: number
}
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b))
export const frac = (n: number, d = 1): Fraction => {
  const g = gcd(n, d) || 1
  return { n: n / g, d: d / g }
}
export const add = (a: Fraction, b: Fraction) => frac(a.n * b.d + b.n * a.d, a.d * b.d)
export const mul = (a: Fraction, b: Fraction) => frac(a.n * b.n, a.d * b.d)
export const mean = (xs: Fraction[]) => mul(xs.reduce(add, frac(0)), frac(1, xs.length))
/** Half up (OPEN O1). Only for values >= 0. */
export const roundHalfUp = (a: Fraction) => Math.floor((2 * a.n + a.d) / (2 * a.d))
/** German notation; "≈" marks values that do not fit in two decimals. */
export const show = (a: Fraction): string => {
  const hundredths = roundHalfUp(mul(a, frac(100)))
  const exact = hundredths * a.d === a.n * 100
  const s = `${Math.floor(hundredths / 100)},${String(hundredths % 100).padStart(2, '0')}`
  return (exact ? '' : '≈ ') + s.replace(/,?0+$/, '')
}
