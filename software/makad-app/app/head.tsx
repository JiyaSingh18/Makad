import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { formatTemp } from '@/src/lib/format'
import { useRobot } from '@/src/hooks/useRobot'
import { robot } from '@/src/sim/robot'
import { Body, Btn, Card, Kicker, Pill, Screen, Slider } from '@/src/ui/kit'
import { hexAlpha, useTheme } from '@/src/ui/theme'

export default function HeadScreen() {
  const snap = useRobot()
  const { settings, accent } = useTheme()
  const [tilt, setTilt] = useState(false)
  const [note, setNote] = useState('Sliders drive the ST3215-HS yaw and the STS3045M pitch and roll.')
  const [rates, setRates] = useState({ x: 0, y: 0, z: 0 })
  const zero = useRef<{ beta: number; gamma: number } | null>(null)

  useEffect(() => {
    if (!tilt) return
    let alive = true
    let motion: { remove: () => void } | null = null
    let gyro: { remove: () => void } | null = null
    ;(async () => {
      try {
        const { DeviceMotion, Gyroscope } = await import('expo-sensors')
        const perm = await DeviceMotion.requestPermissionsAsync()
        await Gyroscope.requestPermissionsAsync()
        const ok = await DeviceMotion.isAvailableAsync()
        if (!alive) return
        if (!perm.granted || !ok) {
          setTilt(false)
          setNote('Motion permission was denied or the gyro is missing. The sliders still drive the head.')
          return
        }
        zero.current = null
        DeviceMotion.setUpdateInterval(50)
        Gyroscope.setUpdateInterval(80)
        motion = DeviceMotion.addListener((sample) => {
          if (!zero.current) zero.current = { beta: sample.rotation.beta, gamma: sample.rotation.gamma }
          const dBeta = sample.rotation.beta - zero.current.beta
          const dGamma = sample.rotation.gamma - zero.current.gamma
          robot.setHead({
            yaw: dGamma * 1.35,
            pitch: -dBeta * 0.55,
            roll: dGamma * 0.35,
          })
        })
        gyro = Gyroscope.addListener((sample) => {
          setRates({ x: sample.x, y: sample.y, z: sample.z })
        })
        setNote('Tilt the phone. Gamma steers yaw, beta steers pitch. Rates below are the raw gyroscope.')
      } catch {
        if (!alive) return
        setTilt(false)
        setNote('Motion sensors are not available here. The sliders still drive the head.')
      }
    })()
    return () => {
      alive = false
      motion?.remove()
      gyro?.remove()
    }
  }, [tilt])

  const nudge = (partial: { yaw?: number; pitch?: number; roll?: number }) => {
    setTilt(false)
    robot.setHead(partial)
  }

  return (
    <Screen kicker="C2 · head" title="Head" back subtitle="Positive yaw looks to Makad's right. Positive pitch looks up. Positive roll drops Makad's right side.">
      <Card>
        <View style={{ height: 160, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 46, height: 18, borderRadius: 8, backgroundColor: hexAlpha(accent, 0.35), marginBottom: 6 }} />
          <View
            style={{
              width: 120,
              height: 78,
              borderRadius: 28,
              borderWidth: 2,
              borderColor: accent,
              backgroundColor: '#10140f',
              transform: [{ translateY: -snap.pitch * 0.6 }, { rotate: `${snap.roll}deg` }],
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View style={{ flexDirection: 'row', gap: 22 }}>
              <View style={{ width: 10, height: 22, borderRadius: 6, backgroundColor: accent }} />
              <View style={{ width: 10, height: 22, borderRadius: 6, backgroundColor: accent }} />
            </View>
          </View>
          <Body dim>Yaw {snap.yaw.toFixed(0)}° from above</Body>
          <View
            style={{
              marginTop: 8,
              width: 0,
              height: 0,
              borderLeftWidth: 8,
              borderRightWidth: 8,
              borderBottomWidth: 16,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderBottomColor: accent,
              transform: [{ rotate: `${-snap.yaw}deg` }],
            }}
          />
        </View>
      </Card>
      <Card>
        <Kicker>Yaw {snap.yaw.toFixed(0)}° · ST3215-HS</Kicker>
        <Slider min={-110} max={110} step={1} value={snap.yaw} onChange={(yaw) => nudge({ yaw })} />
        <Kicker>Pitch {snap.pitch.toFixed(0)}° · STS3045M</Kicker>
        <Slider min={-30} max={40} step={1} value={snap.pitch} onChange={(pitch) => nudge({ pitch })} />
        <Kicker>Roll {snap.roll.toFixed(0)}° · STS3045M</Kicker>
        <Slider min={-35} max={35} step={1} value={snap.roll} onChange={(roll) => nudge({ roll })} />
        <Btn label="Center" onPress={() => { setTilt(false); robot.centerHead() }} />
      </Card>
      <Card>
        <Kicker>Tilt to steer</Kicker>
        <Body dim>{note}</Body>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Pill
            label={tilt ? 'Gyro live' : 'Enable tilt'}
            active={tilt}
            onPress={() => {
              zero.current = null
              setTilt((on) => !on)
            }}
          />
          <Pill
            label="Recenter tilt"
            onPress={() => {
              zero.current = null
            }}
          />
        </View>
        <Body dim>
          gyro x {rates.x.toFixed(2)} · y {rates.y.toFixed(2)} · z {rates.z.toFixed(2)} rad/s
        </Body>
        <Body dim>
          Temps yaw {formatTemp(snap.tempYaw, settings.units)} · pitch {formatTemp(snap.tempPitch, settings.units)} · roll {formatTemp(snap.tempRoll, settings.units)}
        </Body>
      </Card>
    </Screen>
  )
}
