import { clamp, round } from './format.ts'

/** Piecewise open-circuit voltage for a 2S pack, volts. */
const CURVE: readonly (readonly [number, number])[] = [
  [0, 6.0],
  [0.1, 6.9],
  [0.2, 7.15],
  [0.5, 7.4],
  [0.8, 7.9],
  [0.9, 8.1],
  [1, 8.4],
]

export const PACK_WH = 18
export const PACK_NOMINAL_V = 7.2
/** Effective bus resistance used so load sag is visible on the INA226 readout. */
const R_BUS = 0.12

export function openCircuitVoltage(soc: number): number {
  const s = clamp(soc, 0, 1)
  for (let i = 1; i < CURVE.length; i++) {
    const [s1, v1] = CURVE[i - 1]
    const [s2, v2] = CURVE[i]
    if (s <= s2) {
      const u = (s - s1) / (s2 - s1)
      return v1 + (v2 - v1) * u
    }
  }
  return 8.4
}

export function batteryModel(wh: number, current: number): {
  soc: number
  voltage: number
  current: number
  power: number
  wh: number
} {
  const stored = clamp(wh, 0, PACK_WH)
  const soc = stored / PACK_WH
  const voltage = round(Math.max(5.5, openCircuitVoltage(soc) - current * R_BUS), 2)
  const amps = round(current, 2)
  return {
    soc,
    voltage,
    current: amps,
    power: round(voltage * amps, 1),
    wh: round(stored, 2),
  }
}
