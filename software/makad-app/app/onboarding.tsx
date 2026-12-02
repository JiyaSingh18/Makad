import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { markOnboarded } from '@/src/lib/session'
import { DEFAULT_WS } from '@/src/types'
import { robot } from '@/src/sim/robot'
import { Body, Btn, Card, Kicker, Mark, Title } from '@/src/ui/kit'
import { hexAlpha, palette, useTheme } from '@/src/ui/theme'

const DEVICES = [
  {
    id: 'ble',
    kind: 'BLE',
    name: 'M4K4-D',
    meta: 'RSSI −42 dBm · yaw servo awake',
  },
  {
    id: 'wifi',
    kind: 'Wi-Fi',
    name: 'makad-bench',
    meta: '192.168.4.1 · C0 bridge address',
  },
] as const

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets()
  const { accent, update } = useTheme()
  const [found, setFound] = useState<number>(0)
  const [picked, setPicked] = useState<(typeof DEVICES)[number] | null>(null)
  const [pairing, setPairing] = useState(false)
  const spin = useSharedValue(0)

  useEffect(() => {
    spin.value = withRepeat(withTiming(360, { duration: 2200, easing: Easing.linear }), -1, false)
    const a = setTimeout(() => setFound(1), 700)
    const b = setTimeout(() => setFound(2), 1400)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [spin])

  const sweep = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }))

  const finish = (pairedAs: string, wsUrl?: string) => {
    markOnboarded()
    update({ onboarded: true, pairedAs, ...(wsUrl ? { wsUrl } : {}) })
    robot.disconnect()
    router.replace('/')
  }

  const pair = () => {
    if (!picked) return
    setPairing(true)
    setTimeout(() => {
      if (picked.id === 'wifi') finish('makad-bench', DEFAULT_WS)
      else finish('M4K4-D')
    }, 900)
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: insets.bottom + 18, gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Mark size={32} />
        <View>
          <Kicker>Pairing</Kicker>
          <Title>Find Makad</Title>
        </View>
      </View>
      <Body dim>The scan is simulated. No radio is opened, so the panel demo runs with no droid in the room. The simulator is the connection that actually moves.</Body>
      <View style={{ alignItems: 'center', marginVertical: 6 }}>
        <View
          style={{
            width: 168,
            height: 168,
            borderRadius: 84,
            borderWidth: 1,
            borderColor: hexAlpha(accent, 0.35),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View style={{ position: 'absolute', width: 110, height: 110, borderRadius: 55, borderWidth: 1, borderColor: hexAlpha(accent, 0.2) }} />
          <Animated.View style={[{ position: 'absolute', width: 2, height: 78, backgroundColor: accent, top: 6 }, sweep]} />
          <Mark size={28} />
        </View>
      </View>
      <Kicker>{found === 0 ? 'Listening' : `${found} nearby`}</Kicker>
      {DEVICES.slice(0, found).map((device) => (
        <Card key={device.id} style={{ borderColor: picked?.id === device.id ? accent : hexAlpha(accent, 0.16) }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Kicker>{device.kind}</Kicker>
            <Body dim>{picked?.id === device.id ? 'Selected' : 'Tap'}</Body>
          </View>
          <Title size={20}>{device.name}</Title>
          <Body dim>{device.meta}</Body>
          <Btn label={picked?.id === device.id ? 'Selected' : 'Select'} kind={picked?.id === device.id ? 'solid' : 'ghost'} onPress={() => setPicked(device)} />
        </Card>
      ))}
      {picked ? (
        <Card>
          <Body>
            {pairing
              ? 'Handshake logged. The onboard simulator is standing in for the link.'
              : `${picked.name} will be remembered. Motion, eyes and beeps still run on the simulator until a real C0 socket connects.`}
          </Body>
          <Btn label={pairing ? 'Pairing…' : `Pair ${picked.name}`} kind="solid" disabled={pairing} onPress={pair} />
        </Card>
      ) : null}
      <View style={{ flex: 1 }} />
      <Btn label="Use simulator" kind="solid" onPress={() => finish('Simulator')} />
      <Body dim>Use simulator skips the radio story and opens the dashboard. You can pair later from Settings.</Body>
    </View>
  )
}
