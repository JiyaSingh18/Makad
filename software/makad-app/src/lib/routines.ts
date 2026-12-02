import AsyncStorage from '@react-native-async-storage/async-storage'
import type { BeepId } from './audio'
import type { Emotion } from '../types'

export type RoutineStep =
  | { id: string; type: 'look'; yaw: number; pitch: number; roll: number }
  | { id: string; type: 'move'; linear: number; seconds: number }
  | { id: string; type: 'turn'; dir: 'left' | 'right' }
  | { id: string; type: 'emote'; emotion: Emotion }
  | { id: string; type: 'beep'; beep: BeepId }
  | { id: string; type: 'wait'; seconds: number }
  | { id: string; type: 'mode'; mode: 'come_here' | 'follow' | 'dance' | 'patrol' | 'stop' }

export interface Routine {
  id: string
  name: string
  builtIn?: boolean
  steps: RoutineStep[]
}

const KEY = 'makad.routines.v1'

export function nid(): string {
  return `s-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e5).toString(36)}`
}

export const PRESETS: readonly Routine[] = [
  {
    id: 'preset-wake',
    name: 'Wake and greet',
    builtIn: true,
    steps: [
      { id: 'w1', type: 'emote', emotion: 'curious' },
      { id: 'w2', type: 'look', yaw: 0, pitch: 10, roll: 0 },
      { id: 'w3', type: 'beep', beep: 'identity' },
      { id: 'w4', type: 'wait', seconds: 0.7 },
      { id: 'w5', type: 'emote', emotion: 'happy' },
    ],
  },
  {
    id: 'preset-hi',
    name: 'Come say hi',
    builtIn: true,
    steps: [
      { id: 'h1', type: 'mode', mode: 'come_here' },
      { id: 'h2', type: 'wait', seconds: 2.4 },
      { id: 'h3', type: 'emote', emotion: 'love' },
      { id: 'h4', type: 'beep', beep: 'happy' },
    ],
  },
  {
    id: 'preset-spin',
    name: 'Panel spin',
    builtIn: true,
    steps: [
      { id: 'p1', type: 'emote', emotion: 'excited' },
      { id: 'p2', type: 'beep', beep: 'dance' },
      { id: 'p3', type: 'mode', mode: 'dance' },
      { id: 'p4', type: 'wait', seconds: 3.4 },
      { id: 'p5', type: 'look', yaw: -18, pitch: 8, roll: 10 },
      { id: 'p6', type: 'wait', seconds: 0.6 },
      { id: 'p7', type: 'emote', emotion: 'happy' },
    ],
  },
]

export function stepLabel(step: RoutineStep): string {
  switch (step.type) {
    case 'look':
      return `Look  y${step.yaw}  p${step.pitch}  r${step.roll}`
    case 'move':
      return `Move ${step.linear.toFixed(2)} m/s for ${step.seconds.toFixed(1)} s`
    case 'turn':
      return step.dir === 'left' ? 'Turn left' : 'Turn right'
    case 'emote':
      return `Emote · ${step.emotion}`
    case 'beep':
      return `Beep · ${step.beep}`
    case 'wait':
      return `Wait ${step.seconds.toFixed(1)} s`
    case 'mode':
      return `Mode · ${step.mode.replace('_', ' ')}`
    default: {
      const never: never = step
      return never
    }
  }
}

export async function loadRoutines(): Promise<Routine[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Routine[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item) => item && typeof item.name === 'string' && Array.isArray(item.steps))
  } catch {
    return []
  }
}

export async function saveRoutines(routines: Routine[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(routines))
  } catch {
    /* ignore quota */
  }
}
