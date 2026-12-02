import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from '@expo-google-fonts/inter'
import { Montserrat_600SemiBold, Montserrat_700Bold } from '@expo-google-fonts/montserrat'
import { useFonts } from 'expo-font'
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { robot } from '../sim/robot'
import { audio } from '../lib/audio'
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type Settings,
  type ThemeId,
} from '../lib/storage'

export const palette = {
  bg: '#070807',
  bgRaised: '#10140f',
  bgSunken: '#0c100b',
  ink: '#f3f5ea',
  muted: '#9aa18c',
  dim: '#6d7462',
  danger: '#ff4b2e',
  warn: '#ffb020',
  line: 'rgba(243,245,234,0.08)',
}

export const THEMES: Record<ThemeId, { accent: string; onAccent: string; label: string }> = {
  lime: { accent: '#CDF505', onAccent: '#141806', label: 'Lime' },
  amber: { accent: '#FFB020', onAccent: '#1a1203', label: 'Amber' },
  ice: { accent: '#7EE0FF', onAccent: '#041318', label: 'Ice' },
}

export const type = {
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  display: 'Montserrat_700Bold',
  displaySemi: 'Montserrat_600SemiBold',
}

export function hexAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '')
  const n = Number.parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

interface ThemeValue {
  settings: Settings
  ready: boolean
  fontsReady: boolean
  accent: string
  onAccent: string
  update: (patch: Partial<Settings>) => void
}

const Ctx = createContext<ThemeValue | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [ready, setReady] = useState(false)
  const [fontsReady] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
  })
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let live = true
    loadSettings().then((next) => {
      if (!live) return
      setSettings(next)
      robot.setSpeedCap(next.speedCap)
      robot.setWsUrl(next.wsUrl)
      robot.setMuted(next.muted)
      setReady(true)
    })
    return () => {
      live = false
    }
  }, [])

  const update = (patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      if (patch.speedCap !== undefined) robot.setSpeedCap(next.speedCap)
      if (patch.wsUrl !== undefined) robot.setWsUrl(next.wsUrl)
      if (patch.muted !== undefined) robot.setMuted(next.muted)
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        void saveSettings(next)
      }, 180)
      return next
    })
  }

  const value = useMemo<ThemeValue>(() => {
    const theme = THEMES[settings.theme] ?? THEMES.lime
    return {
      settings,
      ready,
      fontsReady,
      accent: theme.accent,
      onAccent: theme.onAccent,
      update,
    }
  }, [settings, ready, fontsReady])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useTheme(): ThemeValue {
  const value = useContext(Ctx)
  if (!value) {
    const theme = THEMES.lime
    return {
      settings: DEFAULT_SETTINGS,
      ready: false,
      fontsReady: false,
      accent: theme.accent,
      onAccent: theme.onAccent,
      update: () => {},
    }
  }
  return value
}

export function unlockAudio(): void {
  audio.unlock()
}
