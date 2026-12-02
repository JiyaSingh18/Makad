import { View } from 'react-native'
import { formatDistance, formatSpeed } from '@/src/lib/format'
import { useRobot } from '@/src/hooks/useRobot'
import { robot } from '@/src/sim/robot'
import { Body, Card, Kicker, Pill, Screen, Slider } from '@/src/ui/kit'
import { FloorMap, Joystick } from '@/src/ui/widgets'
import { useTheme } from '@/src/ui/theme'

const MODES = [
  { id: 'manual', label: 'Manual' },
  { id: 'come_here', label: 'Come here' },
  { id: 'follow', label: 'Follow' },
  { id: 'patrol', label: 'Patrol' },
  { id: 'dance', label: 'Dance' },
] as const

export default function DriveScreen() {
  const snap = useRobot()
  const { settings, update } = useTheme()
  return (
    <Screen
      kicker="C3 · base"
      title="Drive"
      subtitle="Ø84 mm wheels, 170 mm track. Neither wheel is allowed past the speed cap, and the cap never exceeds 0.5 m/s."
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {MODES.map((mode) => (
          <Pill
            key={mode.id}
            label={mode.label}
            active={snap.mode === mode.id}
            onPress={() => {
              if (mode.id === 'manual') robot.stop()
              if (mode.id === 'come_here') robot.comeHere()
              if (mode.id === 'follow') robot.follow()
              if (mode.id === 'patrol') robot.patrol()
              if (mode.id === 'dance') robot.dance()
            }}
          />
        ))}
        <Pill label="Stop" tone="danger" onPress={() => robot.stop()} />
      </View>
      <FloorMap />
      <Body dim>Tap the floor to place yourself. Come-here stops between 0.6 and 0.9 m. Follow gives up past 3 m. The dashed ring is the come-here hold.</Body>
      <Card>
        <Kicker>Stick</Kicker>
        <Joystick />
        <Body dim>
          {formatSpeed(snap.linear, settings.units)} forward · {snap.angular.toFixed(2)} rad/s · L {formatSpeed(snap.vl, settings.units)} · R {formatSpeed(snap.vr, settings.units)}
        </Body>
        <Body dim>
          Pose {snap.x.toFixed(2)}, {snap.y.toFixed(2)} · person {formatDistance(snap.distance, settings.units)}
          {snap.arrived ? ' · holding' : ''}
          {snap.lost ? ' · target lost' : ''}
        </Body>
      </Card>
      <Card>
        <Kicker>Speed cap {formatSpeed(settings.speedCap, settings.units)}</Kicker>
        <Slider
          min={0.15}
          max={0.5}
          step={0.05}
          value={settings.speedCap}
          onChange={(speedCap) => update({ speedCap })}
        />
        <Body dim>The hardware ceiling stays 0.5 m/s. This slider only lowers it for a careful demo.</Body>
      </Card>
    </Screen>
  )
}
