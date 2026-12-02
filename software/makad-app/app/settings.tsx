import Constants from 'expo-constants'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { TextInput, View } from 'react-native'
import { APP_BUILD, APP_VERSION, HARDWARE } from '@/src/content/hardware'
import { PROTOCOL_VERSION } from '@/src/lib/protocol'
import { useRobot } from '@/src/hooks/useRobot'
import { robot } from '@/src/sim/robot'
import { Body, Btn, Card, Kicker, Pill, Screen } from '@/src/ui/kit'
import { THEMES, hexAlpha, palette, type, useTheme } from '@/src/ui/theme'
import type { ThemeId } from '@/src/lib/storage'

export default function SettingsScreen() {
  const snap = useRobot()
  const { settings, update, accent, fontsReady } = useTheme()
  const [url, setUrl] = useState(settings.wsUrl)
  useEffect(() => {
    setUrl(settings.wsUrl)
  }, [settings.wsUrl])
  const version = Constants.expoConfig?.version ?? APP_VERSION
  const build = Constants.expoConfig?.ios?.buildNumber ?? APP_BUILD

  return (
    <Screen kicker="System" title="Settings" back subtitle="Simulator by default. A WebSocket URL talks to C0 when the bench is up. Nothing here stores Apple or Expo credentials.">
      <Card>
        <Kicker>Connection</Kicker>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Pill
            label="Simulator"
            active={snap.conn === 'simulator'}
            onPress={() => {
              robot.disconnect()
              update({ pairedAs: 'Simulator' })
            }}
          />
          <Pill label="WebSocket" active={snap.conn === 'websocket'} onPress={() => robot.connect(url)} />
        </View>
        <TextInput
          value={url}
          onChangeText={(value) => {
            setUrl(value)
            update({ wsUrl: value })
          }}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="ws://192.168.4.1:8765"
          placeholderTextColor={palette.dim}
          style={{
            color: palette.ink,
            borderWidth: 1,
            borderColor: hexAlpha(accent, 0.35),
            borderRadius: 12,
            padding: 12,
            fontFamily: fontsReady ? type.body : undefined,
          }}
        />
        <Body dim>
          {snap.wsStatus}
          {snap.wsError ? ` · ${snap.wsError}` : ''} · protocol v{PROTOCOL_VERSION}
        </Body>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Btn label="Connect" kind="solid" onPress={() => robot.connect(url)} />
          </View>
          <View style={{ flex: 1 }}>
            <Btn label="Disconnect" onPress={() => robot.disconnect()} />
          </View>
        </View>
      </Card>
      <Card>
        <Kicker>Units</Kicker>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pill label="Metric" active={settings.units === 'metric'} onPress={() => update({ units: 'metric' })} />
          <Pill label="Imperial" active={settings.units === 'imperial'} onPress={() => update({ units: 'imperial' })} />
        </View>
        <Kicker>Haptics</Kicker>
        <Pill label={settings.haptics ? 'On' : 'Off'} active={settings.haptics} onPress={() => update({ haptics: !settings.haptics })} />
        <Kicker>Sound</Kicker>
        <Pill label={settings.muted ? 'Muted' : 'Sound on'} active={!settings.muted} onPress={() => update({ muted: !settings.muted })} />
        <Kicker>Theme</Kicker>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(Object.keys(THEMES) as ThemeId[]).map((id) => (
            <Pill key={id} label={THEMES[id].label} active={settings.theme === id} onPress={() => update({ theme: id })} />
          ))}
        </View>
      </Card>
      <Card>
        <Kicker>Pairing</Kicker>
        <Body>Remembered as {settings.pairedAs}.</Body>
        <Btn label="Open pairing" onPress={() => router.push('/onboarding')} />
      </Card>
      <Card>
        <Kicker>About</Kicker>
        <Body>Makad Control {version} · build {build}</Body>
        <Body dim>Companion for M4K4-D. Eyes, drive, head and voice share the simulator and the v1 WebSocket protocol with the web console.</Body>
        {HARDWARE.map((row) => (
          <View key={row.label} style={{ gap: 2, paddingTop: 6 }}>
            <Kicker>{row.label}</Kicker>
            <Body>{row.value}</Body>
          </View>
        ))}
      </Card>
    </Screen>
  )
}
