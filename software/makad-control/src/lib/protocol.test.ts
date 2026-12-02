import { describe, expect, it } from 'vitest'
import { buildCommand, parseInbound } from './protocol.ts'

describe('protocol', () => {
  it('builds a versioned command frame', () => {
    expect(buildCommand('c-3', 100, 'drive', { linear: 0.3, angular: -0.4 })).toEqual({
      v: 1,
      src: 'makad-control',
      id: 'c-3',
      ts: 100,
      type: 'command',
      cmd: 'drive',
      args: { linear: 0.3, angular: -0.4 },
    })
  })

  it('reads a C0 telemetry frame', () => {
    const patch = parseInbound({
      v: 1,
      src: 'c0',
      type: 'telemetry',
      battery: { voltage: 7.82, current: 0.4, soc: 0.8 },
      links: { C0: 'ok', D1: 'ok', c2: 'degraded', C3: 'ok' },
      servos: {
        yaw: { deg: 12, tempC: 34 },
        pitch: { deg: -4, tempC: 31 },
        roll: { deg: 0, tempC: 30 },
      },
      pose: { x: 0.2, y: 1, theta: 0.4 },
      emotion: 'curious',
    })
    expect(patch).toMatchObject({
      voltage: 7.82,
      current: 0.4,
      soc: 0.8,
      yaw: 12,
      pitch: -4,
      roll: 0,
      tempYaw: 34,
      x: 0.2,
      y: 1,
      theta: 0.4,
      emotion: 'curious',
    })
    expect(patch?.links).toEqual({ C0: 'ok', D1: 'ok', C2: 'degraded', C3: 'ok' })
  })

  it('ignores junk and keeps pongs', () => {
    expect(parseInbound('nope')).toBeNull()
    expect(parseInbound({ type: 'pong', id: 'c-9' })).toEqual({ pongId: 'c-9' })
  })
})
