import { Stack, router, useSegments } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useRef, useState } from 'react'
import { StyleSheet, View, useWindowDimensions } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { hasOnboardedThisSession } from '@/src/lib/session'
import { robot } from '@/src/sim/robot'
import { Eyes } from '@/src/ui/Eyes'
import { Kicker, Mark, Title } from '@/src/ui/kit'
import { palette, SettingsProvider, useTheme } from '@/src/ui/theme'

export { ErrorBoundary } from 'expo-router'

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <Shell />
      </SettingsProvider>
    </SafeAreaProvider>
  )
}

function Shell() {
  const { width, height } = useWindowDimensions()
  const segments = useSegments()
  const { ready, settings, accent } = useTheme()
  const [splash, setSplash] = useState(true)
  const opened = useRef(Date.now())

  useEffect(() => {
    robot.start()
  }, [])

  useEffect(() => {
    if (!ready) return
    const wait = Math.max(0, 680 - (Date.now() - opened.current))
    const id = setTimeout(() => {
      const parts = segments as string[]
      const atHome = parts.length === 0 || (parts[0] === '(tabs)' && (parts.length === 1 || parts[1] === 'index'))
      if (!settings.onboarded && !hasOnboardedThisSession() && atHome) router.replace('/onboarding')
      setSplash(false)
    }, wait)
    return () => clearTimeout(id)
  }, [ready, segments, settings.onboarded])

  const wide = width >= 860
  const frameH = Math.min(height - 28, 880)

  return (
    <View style={[styles.root, wide ? styles.stage : null]}>
      <StatusBar style="light" />
      <View
        style={
          wide
            ? {
                width: 400,
                height: frameH,
                borderRadius: 34,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: accent,
                backgroundColor: palette.bg,
              }
            : styles.fill
        }
      >
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }} />
        {splash ? (
          <View testID="makad-splash" style={styles.splash}>
            <Mark size={42} />
            <Kicker>M4K4-D</Kicker>
            <Title>Makad</Title>
            <View style={{ width: '100%', marginTop: 12 }}>
              <Eyes height={180} />
            </View>
          </View>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  stage: { backgroundColor: '#050605', alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1, backgroundColor: palette.bg },
  splash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: palette.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
    zIndex: 20,
  },
})
