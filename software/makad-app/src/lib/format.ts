export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

export function round(n: number, digits = 2): number {
  const p = 10 ** digits
  return Math.round(n * p) / p
}

export function pad(n: number): string {
  return String(Math.trunc(Math.abs(n))).padStart(2, '0')
}

export function formatClock(ms: number): string {
  const d = new Date(ms)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export function formatMinute(ms: number): string {
  const d = new Date(ms)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds))
  if (s < 60) return `${s} second${s === 1 ? '' : 's'}`
  const m = Math.floor(s / 60)
  const r = s % 60
  const min = `${m} minute${m === 1 ? '' : 's'}`
  if (r === 0) return min
  return `${min} ${r} second${r === 1 ? '' : 's'}`
}

export function formatRemain(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`
}

export type Units = 'metric' | 'imperial'

export function formatDistance(meters: number, units: Units): string {
  if (units === 'imperial') return `${(meters * 3.28084).toFixed(2)} ft`
  return `${meters.toFixed(2)} m`
}

export function formatSpeed(mps: number, units: Units): string {
  if (units === 'imperial') return `${(mps * 3.28084).toFixed(2)} ft/s`
  return `${mps.toFixed(2)} m/s`
}

export function formatTemp(celsius: number, units: Units): string {
  if (units === 'imperial') return `${((celsius * 9) / 5 + 32).toFixed(1)} °F`
  return `${celsius.toFixed(1)} °C`
}
