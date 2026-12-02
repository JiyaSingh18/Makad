import AsyncStorage from '@react-native-async-storage/async-storage'
import type { EyeShape } from './eyeColor'
import type { Units } from './format'
import { DEFAULT_WS } from '../types'

export type ThemeId = 'lime' | 'amber' | 'ice'

export interface Settings {
  units: Units
  haptics: boolean
  theme: ThemeId
  speedCap: number
  speak: boolean
  muted: boolean
  eyeScale: number
  eyeColor: string | null
  eyeShape: EyeShape
  onboarded: boolean
  pairedAs: string
  wsUrl: string
}

export const DEFAULT_SETTINGS: Settings = {
  units: 'metric',
  haptics: true,
  theme: 'lime',
  speedCap: 0.5,
  speak: false,
  muted: false,
  eyeScale: 1,
  eyeColor: null,
  eyeShape: 'pill',
  onboarded: false,
  pairedAs: 'Simulator',
  wsUrl: DEFAULT_WS,
}

const KEY = 'makad.settings.v1'

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<Settings>
    return { ...DEFAULT_SETTINGS, ...parsed }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(settings))
  } catch {
    /* storage can be blocked in private mode */
  }
}
