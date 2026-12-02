import type { Emotion, LinkId, LinkState } from '../types.ts'

export const PROTOCOL_VERSION = 1

export interface CommandMessage {
  v: 1
  src: 'makad-control'
  id: string
  ts: number
  type: 'command'
  cmd: string
  args: Record<string, string | number | boolean>
}

export function buildCommand(
  id: string,
  ts: number,
  cmd: string,
  args: Record<string, string | number | boolean>,
): CommandMessage {
  return { v: PROTOCOL_VERSION, src: 'makad-control', id, ts, type: 'command', cmd, args }
}

export interface TelemetryPatch {
  voltage?: number
  current?: number
  soc?: number
  links?: Partial<Record<LinkId, LinkState>>
  yaw?: number
  pitch?: number
  roll?: number
  tempYaw?: number
  tempPitch?: number
  tempRoll?: number
  x?: number
  y?: number
  theta?: number
  emotion?: Emotion
  text?: string
  level?: 'info' | 'warn'
  pongId?: string
  ackId?: string
  ackOk?: boolean
}

const EMOTIONS = new Set<Emotion>(['idle', 'happy', 'curious', 'sleepy', 'excited', 'sad', 'angry', 'love'])
const LINKS: LinkId[] = ['C0', 'D1', 'C2', 'C3']
const LINK_STATES = new Set<LinkState>(['ok', 'degraded', 'down'])

function num(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function rec(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : null
}

export function parseInbound(data: unknown): TelemetryPatch | null {
  const msg = rec(data)
  if (!msg) return null
  const type = msg.type
  if (type === 'pong') {
    return typeof msg.id === 'string' ? { pongId: msg.id } : {}
  }
  if (type === 'ack') {
    return {
      ackId: typeof msg.id === 'string' ? msg.id : undefined,
      ackOk: msg.ok !== false,
    }
  }
  if (type === 'event') {
    return {
      text: typeof msg.text === 'string' ? msg.text : undefined,
      level: msg.level === 'warn' ? 'warn' : 'info',
    }
  }
  if (type !== 'telemetry') return null

  const patch: TelemetryPatch = {}
  const battery = rec(msg.battery)
  if (battery) {
    patch.voltage = num(battery.voltage)
    patch.current = num(battery.current)
    patch.soc = num(battery.soc)
  }
  const links = rec(msg.links)
  if (links) {
    const next: Partial<Record<LinkId, LinkState>> = {}
    for (const id of LINKS) {
      const raw = links[id] ?? links[id.toLowerCase()]
      if (typeof raw === 'string' && LINK_STATES.has(raw as LinkState)) next[id] = raw as LinkState
    }
    if (Object.keys(next).length) patch.links = next
  }
  const servos = rec(msg.servos)
  if (servos) {
    const yaw = rec(servos.yaw)
    const pitch = rec(servos.pitch)
    const roll = rec(servos.roll)
    patch.yaw = yaw ? num(yaw.deg) : undefined
    patch.pitch = pitch ? num(pitch.deg) : undefined
    patch.roll = roll ? num(roll.deg) : undefined
    patch.tempYaw = yaw ? num(yaw.tempC) : undefined
    patch.tempPitch = pitch ? num(pitch.tempC) : undefined
    patch.tempRoll = roll ? num(roll.tempC) : undefined
  }
  const pose = rec(msg.pose)
  if (pose) {
    patch.x = num(pose.x)
    patch.y = num(pose.y)
    patch.theta = num(pose.theta)
  }
  if (typeof msg.emotion === 'string' && EMOTIONS.has(msg.emotion as Emotion)) {
    patch.emotion = msg.emotion as Emotion
  }
  return patch
}
