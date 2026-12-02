import { describe, expect, it } from 'vitest'
import { batteryModel, openCircuitVoltage, PACK_WH } from './power.ts'

describe('batteryModel', () => {
  it('reads a believable bus voltage at a healthy charge', () => {
    const pack = batteryModel(PACK_WH * 0.82, 0.36)
    expect(pack.voltage).toBeGreaterThan(7.5)
    expect(pack.voltage).toBeLessThan(8.2)
    expect(pack.soc).toBeCloseTo(0.82)
  })

  it('sags when the motors pull current', () => {
    const idle = batteryModel(PACK_WH * 0.82, 0.36)
    const drive = batteryModel(PACK_WH * 0.82, 1.4)
    expect(drive.voltage).toBeLessThan(idle.voltage)
  })

  it('anchors the ends of the 2S curve', () => {
    expect(openCircuitVoltage(1)).toBeCloseTo(8.4)
    expect(openCircuitVoltage(0)).toBeCloseTo(6)
  })
})
