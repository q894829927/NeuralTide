export function clamp(v: number, a: number, b: number) {
  return Math.min(b, Math.max(a, v))
}
export function round(v: number) {
  return Math.round(v * 10) / 10
}
export const sum = (a: number[]) => a.reduce((s, n) => s + n, 0)
export function rng(seed: string) {
  let state = 2166136261
  for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619)
  return () => {
    let z = (state = (state + 0x6d2b79f5) | 0)
    z = Math.imul(z ^ (z >>> 15), z | 1)
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61)
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296
  }
}
export function shuffled<T>(items: readonly T[], random: () => number) {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor(random() * (i + 1))
    ;[a[i], a[k]] = [a[k], a[i]]
  }
  return a
}
export function pick<T>(arr: readonly T[], random: () => number): T {
  return arr[Math.floor(random() * arr.length)]
}
export function maxBy<T>(arr: T[], score: (x: T) => number): T | undefined {
  let top: T | undefined,
    high = -Infinity
  for (const x of arr) {
    const s = score(x)
    if (s > high) {
      top = x
      high = s
    }
  }
  return top
}
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
export function safeName(value: string, n = 22) {
  return value
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '')
    .trim()
    .slice(0, n)
}
