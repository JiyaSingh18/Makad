import { useEffect, useState } from 'react'
import { TextInput, View } from 'react-native'
import { formatClock, formatRemain } from '@/src/lib/format'
import { useRobot } from '@/src/hooks/useRobot'
import { robot } from '@/src/sim/robot'
import { Body, Btn, Card, Kicker, Pill, Screen, Slider } from '@/src/ui/kit'
import { hexAlpha, palette, type, useTheme } from '@/src/ui/theme'

export default function UtilitiesScreen() {
  const snap = useRobot()
  const { accent, fontsReady } = useTheme()
  const [now, setNow] = useState<number | null>(null)
  const [seconds, setSeconds] = useState(60)
  const [alarm, setAlarm] = useState('07:30')
  const [remain, setRemain] = useState<string | null>(null)

  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => {
      const t = Date.now()
      setNow(t)
      setRemain(snap.timerEndsAt ? formatRemain(snap.timerEndsAt - t) : null)
    }, 250)
    return () => clearInterval(id)
  }, [snap.timerEndsAt])

  const date = now
    ? new Date(now).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
    : '—'

  return (
    <Screen kicker="Time and vibe" title="Utilities" back subtitle="Clock, timer, alarm, and eyes that pulse with a beat. The alarm rings when that minute begins.">
      <Card>
        <Kicker>{date}</Kicker>
        <Body style={{ fontSize: 42, letterSpacing: 1, fontFamily: fontsReady ? type.display : undefined }}>{now ? formatClock(now) : '--:--:--'}</Body>
      </Card>
      <Card>
        <Kicker>Timer {remain ?? formatRemain(seconds * 1000)}</Kicker>
        <Slider min={5} max={300} step={5} value={seconds} onChange={setSeconds} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[15, 60, 180, 300].map((value) => (
            <Pill key={value} label={value < 60 ? `${value}s` : `${value / 60}m`} active={seconds === value} onPress={() => setSeconds(value)} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Btn label="Start" kind="solid" onPress={() => robot.armTimer(seconds)} />
          </View>
          <View style={{ flex: 1 }}>
            <Btn label="Cancel" onPress={() => robot.cancelTimer()} />
          </View>
        </View>
        {snap.alarmRinging || snap.timerFlashUntil > 0 ? <Btn label="Dismiss alert" kind="danger" onPress={() => robot.dismissAlert()} /> : null}
      </Card>
      <Card>
        <Kicker>Alarm</Kicker>
        <TextInput
          value={alarm}
          onChangeText={setAlarm}
          placeholder="07:30"
          placeholderTextColor={palette.dim}
          style={{
            color: palette.ink,
            borderWidth: 1,
            borderColor: hexAlpha(accent, 0.35),
            borderRadius: 12,
            padding: 12,
            fontSize: 20,
            fontFamily: fontsReady ? type.displaySemi : undefined,
          }}
        />
        <Body dim>{snap.alarmAt ? `Armed for ${snap.alarmAt}` : 'No alarm armed.'}</Body>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Btn
              label="Set"
              kind="solid"
              onPress={() => {
                if (/^\d{1,2}:\d{2}$/.test(alarm.trim())) robot.setAlarm(alarm.trim().padStart(5, '0'))
              }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Btn label="Clear" onPress={() => robot.setAlarm(null)} />
          </View>
        </View>
      </Card>
      <Card>
        <Kicker>Vibe</Kicker>
        <Body dim>
          {snap.vibeOn ? `Source ${snap.vibeSource}. Level ${(snap.vibe * 100).toFixed(0)}%.` : 'Off. The beat is generated in the app. The mic is analysed and not played back.'}
        </Body>
        <View style={{ height: 8, borderRadius: 99, backgroundColor: '#22281c', overflow: 'hidden' }}>
          <View style={{ width: `${Math.round(snap.vibe * 100)}%`, height: '100%', backgroundColor: accent }} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Pill label="Beat 96" active={snap.vibeSource === 'beat'} onPress={() => void robot.startVibe('beat')} />
          <Pill label="Mic" active={snap.vibeSource === 'mic'} onPress={() => void robot.startVibe('mic')} />
          <Pill label="Off" tone="danger" onPress={() => robot.stopVibe()} />
        </View>
      </Card>
    </Screen>
  )
}
