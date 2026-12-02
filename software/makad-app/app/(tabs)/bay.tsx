import { router } from 'expo-router'
import { Pressable, View } from 'react-native'
import { Body, Card, Kicker, Screen, Title } from '@/src/ui/kit'
import { hexAlpha, useTheme } from '@/src/ui/theme'

const BAYS: { href: '/head' | '/vision' | '/routines' | '/utilities' | '/telemetry' | '/diagnostics' | '/settings'; kicker: string; title: string; blurb: string }[] = [
  { href: '/head', kicker: 'C2', title: 'Head', blurb: 'Yaw, pitch, roll, and tilt-to-steer from the phone gyro.' },
  { href: '/vision', kicker: 'CAM', title: 'Vision', blurb: 'Simulated face tracking, with the phone camera if you allow it.' },
  { href: '/routines', kicker: 'SEQ', title: 'Routines', blurb: 'Chain look, move, emote, beep and wait. Saved on the phone.' },
  { href: '/utilities', kicker: 'TIME', title: 'Utilities', blurb: 'Clock, timer, alarm, and a music vibe mode.' },
  { href: '/telemetry', kicker: 'INA', title: 'Telemetry', blurb: 'Pack, servo temps, motor speeds, and the event log.' },
  { href: '/diagnostics', kicker: 'BITE', title: 'Diagnostics', blurb: 'Self-test each controller and servo on the simulator.' },
  { href: '/settings', kicker: 'SYS', title: 'Settings', blurb: 'Link, units, haptics, theme, and the hardware sheet.' },
]

export default function BayScreen() {
  const { accent } = useTheme()
  return (
    <Screen kicker="Service bay" title="Bay" subtitle="Everything that is not on the front tabs. Same droid, same simulator.">
      {BAYS.map((bay) => (
        <Pressable key={bay.href} accessibilityRole="button" onPress={() => router.push(bay.href)}>
          <Card style={{ borderColor: hexAlpha(accent, 0.22) }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Kicker>{bay.kicker}</Kicker>
              <Body dim>Open</Body>
            </View>
            <Title size={22}>{bay.title}</Title>
            <Body dim>{bay.blurb}</Body>
          </Card>
        </Pressable>
      ))}
    </Screen>
  )
}
