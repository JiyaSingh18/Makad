export type Emotion =
  | 'idle'
  | 'happy'
  | 'curious'
  | 'sleepy'
  | 'excited'
  | 'sad'
  | 'angry'
  | 'love'

export type DriveMode = 'manual' | 'come_here' | 'follow' | 'dance' | 'patrol'

export type LinkId = 'C0' | 'D1' | 'C2' | 'C3'

export type LinkState = 'ok' | 'degraded' | 'down'

export type LedMode = 'idle' | 'listen' | 'ack' | 'warn' | 'alert'

export type FaceStatus = 'off' | 'no-detector' | 'denied' | 'unavailable' | 'on'

export type ConnMode = 'simulator' | 'websocket'

export type WsStatus = 'idle' | 'connecting' | 'connected' | 'error'

export type VibeSource = 'off' | 'beat' | 'mic'

export type LogLevel = 'info' | 'warn' | 'cmd' | 'beep'

export interface LogEntry {
  id: number
  t: number
  level: LogLevel
  text: string
}

export interface HistorySample {
  t: number
  voltage: number
  current: number
  tempYaw: number
  tempPitch: number
  tempRoll: number
  vl: number
  vr: number
}

export interface RobotSnapshot {
  wall: number
  emotion: Emotion
  gazeX: number
  gazeY: number
  blink: number
  vibe: number
  vibeOn: boolean
  vibeSource: VibeSource
  yaw: number
  pitch: number
  roll: number
  yawTarget: number
  pitchTarget: number
  rollTarget: number
  tempYaw: number
  tempPitch: number
  tempRoll: number
  tempC0: number
  x: number
  y: number
  theta: number
  linear: number
  angular: number
  vl: number
  vr: number
  mode: DriveMode
  inputX: number
  inputY: number
  personX: number
  personY: number
  distance: number
  arrived: boolean
  lost: boolean
  trail: ReadonlyArray<{ x: number; y: number }>
  voltage: number
  current: number
  power: number
  soc: number
  wh: number
  links: Record<LinkId, LinkState>
  rtt: Record<LinkId, number | null>
  led: LedMode
  ledTick: number
  conn: ConnMode
  wsStatus: WsStatus
  wsUrl: string
  wsError: string
  events: readonly LogEntry[]
  history: readonly HistorySample[]
  speedCap: number
  heard: string
  interim: string
  reply: string
  beepLine: string
  aside: string
  listening: boolean
  muted: boolean
  timerEndsAt: number | null
  timerSeconds: number
  timerFlashUntil: number
  alarmAt: string | null
  alarmRinging: boolean
  face: FaceStatus
  booting: number
  headManual: boolean
}

export const EMOTIONS: readonly { id: Emotion; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'happy', label: 'Happy' },
  { id: 'curious', label: 'Curious' },
  { id: 'sleepy', label: 'Sleepy' },
  { id: 'excited', label: 'Excited' },
  { id: 'sad', label: 'Sad' },
  { id: 'angry', label: 'Angry' },
  { id: 'love', label: 'Love' },
]

export const LINK_INFO: readonly { id: LinkId; name: string; role: string }[] = [
  { id: 'C0', name: 'Pi 5', role: 'Behaviour' },
  { id: 'D1', name: 'LCD', role: 'Eyes' },
  { id: 'C2', name: 'Head', role: 'Servos' },
  { id: 'C3', name: 'Base', role: 'Drive' },
]

export const DEFAULT_WS = 'ws://192.168.4.1:8765'
