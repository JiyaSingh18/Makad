import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { LINK_INFO } from '@/src/types'
import { formatClock, formatDistance, formatSpeed, formatTemp } from '@/src/lib/format'
import { useRobot } from '@/src/hooks/useRobot'
import { Body, Card, Kicker, Pill, Screen, Title } from '@/src/ui/kit'
import { Eyes } from '@/src/ui/Eyes'
import { palette, type, useTheme } from '@/src/ui/theme'
import { robot } from '@/src/sim/robot'

export default function HomeScreen() {
  const snap = useRobot()
  const { settings, accent, fontsReady } = useTheme()
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const soc = Math.round(snap.soc * 100)
  const linkTone = (state: string) => (state === 'ok' ? 'accent' : state === 'degraded' ? 'warn' : 'danger')

  return (
    <Screen kicker={settings.pairedAs} title="Makad" subtitle="Personal droid · simulator is the live path until C0 answers.">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Pill label={snap.conn === 'simulator' ? 'Simulator' : snap.wsStatus} active={snap.conn === 'simulator' && snap.wsStatus !== 'error'} tone={snap.wsStatus === 'error' ? 'danger' : 'accent'} />
        <Title size={18}>{now ? formatClock(now) : '--:--:--'}</Title>
      </View>
      <Eyes />
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <View>
            <Kicker>Mood</Kicker>
            <Title size={26}>{snap.emotion}</Title>
          </View>
          <Body dim>{snap.beepLine || 'bweep'}</Body>
        </View>
        <Body>{snap.reply || 'Head was down. Eyes are coming up.'}</Body>
        {snap.aside ? <Body dim>{snap.aside}</Body> : null}
      </Card>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Kicker>Pack · 2S 18650</Kicker>
          <Body>{soc}%</Body>
        </View>
        <View style={{ height: 8, borderRadius: 99, backgroundColor: '#22281c', overflow: 'hidden' }}>
          <View style={{ width: `${Math.max(4, soc)}%`, height: '100%', backgroundColor: soc < 20 ? palette.danger : accent }} />
        </View>
        <Body dim>
          {snap.voltage.toFixed(2)} V · {snap.current.toFixed(2)} A · {snap.power.toFixed(1)} W · {snap.wh.toFixed(1)} Wh
        </Body>
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {LINK_INFO.map((link) => (
          <Pill key={link.id} label={`${link.id} ${snap.links[link.id]}`} tone={linkTone(snap.links[link.id])} active={snap.links[link.id] === 'ok'} />
        ))}
      </View>
      <Card>
        <Kicker>Quick actions</Kicker>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Pill label="Come here" onPress={() => robot.comeHere()} active={snap.mode === 'come_here'} />
          <Pill label="Follow" onPress={() => robot.follow()} active={snap.mode === 'follow'} />
          <Pill label="Patrol" onPress={() => robot.patrol()} active={snap.mode === 'patrol'} />
          <Pill label="Dance" onPress={() => robot.dance()} active={snap.mode === 'dance'} />
          <Pill label="Stop" onPress={() => robot.stop()} tone="danger" />
          <Pill label="Happy" onPress={() => robot.setEmotion('happy')} active={snap.emotion === 'happy'} />
        </View>
      </Card>
      <Card>
        <Body dim style={{ fontFamily: fontsReady ? type.medium : undefined }}>
          {formatSpeed(Math.abs(snap.linear), settings.units)} · head y {snap.yaw.toFixed(0)}° p {snap.pitch.toFixed(0)}° r {snap.roll.toFixed(0)}°
        </Body>
        <Body dim>
          Range {formatDistance(snap.distance, settings.units)} · yaw servo {formatTemp(snap.tempYaw, settings.units)} · Pi {formatTemp(snap.tempC0, settings.units)}
        </Body>
      </Card>
    </Screen>
  )
}
