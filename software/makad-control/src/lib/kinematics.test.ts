import { describe, expect, it } from 'vitest'
import { integrate, limitDrive, seekPerson, wheelRpm, V_MAX } from './kinematics.ts'

describe('limitDrive', () => {
  it('holds a straight 0.5 m/s', () => {
    const drive = limitDrive(0.5, 0)
    expect(drive.linear).toBeCloseTo(0.5)
    expect(drive.vl).toBeCloseTo(0.5)
    expect(drive.vr).toBeCloseTo(0.5)
  })

  it('scales a fast turn so neither wheel exceeds the cap', () => {
    const drive = limitDrive(0.5, 10)
    expect(Math.max(Math.abs(drive.vl), Math.abs(drive.vr))).toBeLessThanOrEqual(V_MAX + 1e-9)
    expect(Math.abs(drive.linear)).toBeLessThanOrEqual(V_MAX)
  })

  it('turns left by reversing the left wheel', () => {
    const drive = limitDrive(0, 1)
    expect(drive.vl).toBeLessThan(0)
    expect(drive.vr).toBeGreaterThan(0)
  })
})

describe('integrate', () => {
  it('drives forward along +y when heading is zero', () => {
    const pose = integrate({ x: 0, y: 0, theta: 0 }, 1, 0, 1)
    expect(pose.x).toBeCloseTo(0)
    expect(pose.y).toBeCloseTo(1)
    expect(pose.blocked).toBe(false)
  })

  it('a positive heading faces -x, a left turn from straight ahead', () => {
    const pose = integrate({ x: 0, y: 0, theta: Math.PI / 2 }, 1, 0, 1)
    expect(pose.x).toBeCloseTo(-1)
    expect(pose.y).toBeCloseTo(0)
  })

  it('stops the body on the room wall', () => {
    const pose = integrate({ x: 1.8, y: 0, theta: -Math.PI / 2 }, 0.5, 0, 1)
    expect(pose.blocked).toBe(true)
    expect(pose.x).toBeLessThanOrEqual(1.82)
  })
})

describe('seekPerson', () => {
  it('approaches someone straight ahead under the speed cap', () => {
    const seek = seekPerson({ mode: 'come_here', x: 0, y: 0, theta: 0, personX: 0, personY: 2 })
    expect(seek.distance).toBeCloseTo(2)
    expect(seek.linear).toBeGreaterThan(0.4)
    expect(seek.linear).toBeLessThanOrEqual(V_MAX)
    expect(Math.abs(seek.angular)).toBeLessThan(0.2)
    expect(seek.arrived).toBe(false)
    expect(seek.lost).toBe(false)
  })

  it('holds inside the 0.6 to 0.9 m come-here band', () => {
    const seek = seekPerson({ mode: 'come_here', x: 0, y: 0, theta: 0, personX: 0, personY: 0.75 })
    expect(seek.arrived).toBe(true)
    expect(seek.linear).toBe(0)
  })

  it('turns in place when the person is behind', () => {
    const seek = seekPerson({ mode: 'come_here', x: 0, y: 0, theta: 0, personX: 0, personY: -1.5 })
    expect(seek.linear).toBe(0)
    expect(Math.abs(seek.angular)).toBeGreaterThan(0.5)
  })

  it('turns right when the person is on the right', () => {
    const seek = seekPerson({ mode: 'come_here', x: 0, y: 0, theta: 0, personX: 1.5, personY: 0 })
    expect(seek.linear).toBe(0)
    expect(seek.angular).toBeLessThan(0)
  })

  it('gives up on follow past 3 m', () => {
    const seek = seekPerson({ mode: 'follow', x: 0, y: 0, theta: 0, personX: 0, personY: 3.2 })
    expect(seek.lost).toBe(true)
    expect(seek.linear).toBe(0)
  })
})

describe('wheelRpm', () => {
  it('matches 84 mm wheels at the speed cap', () => {
    expect(wheelRpm(0.5)).toBeCloseTo((0.5 / 0.042) * (60 / (2 * Math.PI)), 5)
  })
})
