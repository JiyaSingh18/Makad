import { clamp } from './format.ts'

/** Differential-drive geometry from the M4K4-D baseline. */
export const TRACK_M = 0.17
export const WHEEL_DIAMETER_M = 0.084
export const WHEEL_RADIUS_M = WHEEL_DIAMETER_M / 2
/** V1 follow cap. Wheel speed, not just the chassis centre, stays under this. */
export const V_MAX = 0.5

export const MAP = { minX: -2, maxX: 2, minY: -1.5, maxY: 1.5 }
export const ROOM = { minX: -1.82, maxX: 1.82, minY: -1.32, maxY: 1.32 }

export const COME_STOP = 0.75
export const COME_NEAR = 0.6
export const COME_FAR = 0.9
export const FOLLOW_GAP = 1.05
export const FOLLOW_LOST = 3

export interface Pose {
  x: number
  y: number
  theta: number
}

export function wrapAngle(a: number): number {
  let x = a
  while (x > Math.PI) x -= Math.PI * 2
  while (x < -Math.PI) x += Math.PI * 2
  return x
}

export interface Drive {
  linear: number
  angular: number
  vl: number
  vr: number
}

/** Positive angular is counter-clockwise (a left turn). Caps each wheel at V_MAX. */
export function limitDrive(linear: number, angular: number): Drive {
  let vl = linear - angular * (TRACK_M / 2)
  let vr = linear + angular * (TRACK_M / 2)
  const peak = Math.max(Math.abs(vl), Math.abs(vr))
  if (peak > V_MAX) {
    const scale = V_MAX / peak
    vl *= scale
    vr *= scale
    linear *= scale
    angular *= scale
  }
  return { linear, angular, vl, vr }
}

export function wheelRpm(mps: number): number {
  return (mps / WHEEL_RADIUS_M) * (60 / (2 * Math.PI))
}

export function integrate(pose: Pose, linear: number, angular: number, dt: number): Pose & { blocked: boolean } {
  // Heading 0 faces +y. Positive heading is a left turn (counter-clockwise), matching limitDrive.
  let x = pose.x - Math.sin(pose.theta) * linear * dt
  let y = pose.y + Math.cos(pose.theta) * linear * dt
  const theta = wrapAngle(pose.theta + angular * dt)
  const blocked = x < ROOM.minX || x > ROOM.maxX || y < ROOM.minY || y > ROOM.maxY
  if (blocked) {
    x = clamp(x, ROOM.minX, ROOM.maxX)
    y = clamp(y, ROOM.minY, ROOM.maxY)
  }
  return { x, y, theta, blocked }
}

export interface Seek {
  linear: number
  angular: number
  distance: number
  arrived: boolean
  lost: boolean
}

/**
 * Come-here stops inside 0.6–0.9 m. Follow keeps about a metre and gives up past 3 m.
 * Heading zero looks along +y.
 */
export function seekPerson(input: {
  mode: 'come_here' | 'follow'
  x: number
  y: number
  theta: number
  personX: number
  personY: number
}): Seek {
  const dx = input.personX - input.x
  const dy = input.personY - input.y
  const distance = Math.hypot(dx, dy)
  const target = Math.atan2(-dx, dy)
  const err = wrapAngle(target - input.theta)

  if (input.mode === 'follow' && distance > FOLLOW_LOST) {
    return { linear: 0, angular: 0.7, distance, arrived: false, lost: true }
  }

  const stop = input.mode === 'come_here' ? COME_STOP : FOLLOW_GAP
  const near = input.mode === 'come_here' ? COME_NEAR : FOLLOW_GAP - 0.25
  const far = input.mode === 'come_here' ? COME_FAR : FOLLOW_GAP + 0.3
  const turn = clamp(err * 2.3, -1.8, 1.8)

  if (distance > far && Math.abs(err) > 0.85) {
    return { linear: 0, angular: turn, distance, arrived: false, lost: false }
  }
  if (distance > far) {
    const linear = Math.min(V_MAX, Math.max(0, distance - stop) * 0.85)
    return { linear, angular: turn, distance, arrived: false, lost: false }
  }
  if (distance < near) {
    return {
      linear: -Math.min(0.22, (near - distance) * 0.8),
      angular: turn,
      distance,
      arrived: false,
      lost: false,
    }
  }
  return {
    linear: 0,
    angular: Math.abs(err) > 0.08 ? turn : 0,
    distance,
    arrived: Math.abs(err) < 0.35,
    lost: false,
  }
}
