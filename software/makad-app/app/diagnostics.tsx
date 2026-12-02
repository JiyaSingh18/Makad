import { useState } from 'react'
import { View } from 'react-native'
import { robot } from '@/src/sim/robot'
import { Body, Btn, Card, Kicker, Screen } from '@/src/ui/kit'
import { palette, useTheme } from '@/src/ui/theme'

const CHECKS: { id: string; title: string; detail: string }[] = [
  { id: 'c0', title: 'C0 · Raspberry Pi 5', detail: 'Behaviour core answers on the virtual link.' },
  { id: 'd1', title: 'D1 · ESP32-S3 display', detail: '800×480 eyes framebuffer.' },
  { id: 'c2', title: 'C2 · ESP32-S3 head', detail: 'Servo bus and local safety.' },
  { id: 'yaw', title: 'Yaw · ST3215-HS', detail: 'Nudge to +30° and read temperature.' },
  { id: 'pitch', title: 'Pitch · STS3045M', detail: 'Nudge toward +18°.' },
  { id: 'roll', title: 'Roll · STS3045M', detail: 'Nudge toward −16°.' },
  { id: 'c3', title: 'C3 · ESP32-S3 base', detail: 'Diff-drive loop under the 0.5 m/s cap.' },
  { id: 'bus', title: 'RS-422', detail: 'C0 to D1, C2 and C3.' },
  { id: 'pack', title: '2S 18650 pack', detail: 'INA226-style voltage and current.' },
]

type Row = { id: string; state: 'wait' | 'run' | 'pass' | 'fail'; line: string }

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export default function DiagnosticsScreen() {
  const { accent } = useTheme()
  const [rows, setRows] = useState<Row[]>(CHECKS.map((check) => ({ id: check.id, state: 'wait', line: check.detail })))
  const [running, setRunning] = useState(false)
  const [summary, setSummary] = useState('Ready. This self-test never leaves the simulator.')

  const run = async () => {
    setRunning(true)
    setSummary('Running built-in test.')
    const next = CHECKS.map((check) => ({ id: check.id, state: 'wait' as const, line: check.detail }))
    setRows(next)
    let failed = 0
    for (let i = 0; i < CHECKS.length; i++) {
      const check = CHECKS[i]
      setRows((prev) => prev.map((row, index) => (index === i ? { ...row, state: 'run' } : row)))
      if (check.id === 'yaw') robot.setHead({ yaw: 30 })
      if (check.id === 'pitch') robot.setHead({ pitch: 18 })
      if (check.id === 'roll') robot.setHead({ roll: -16 })
      await delay(480)
      const snap = robot.get()
      const links = snap.links
      let ok = true
      let line = check.detail
      if (check.id === 'c0') ok = links.C0 === 'ok'
      if (check.id === 'd1') ok = links.D1 === 'ok'
      if (check.id === 'c2') ok = links.C2 === 'ok'
      if (check.id === 'c3') ok = links.C3 === 'ok'
      if (check.id === 'bus') ok = links.C0 === 'ok' && links.D1 === 'ok' && links.C2 === 'ok' && links.C3 === 'ok'
      if (check.id === 'yaw') line = `Angle ${snap.yaw.toFixed(0)}° · ${snap.tempYaw.toFixed(1)} °C`
      if (check.id === 'pitch') line = `Angle ${snap.pitch.toFixed(0)}° · ${snap.tempPitch.toFixed(1)} °C`
      if (check.id === 'roll') line = `Angle ${snap.roll.toFixed(0)}° · ${snap.tempRoll.toFixed(1)} °C`
      if (check.id === 'pack') {
        ok = snap.voltage > 6.2
        line = `${snap.voltage.toFixed(2)} V · ${snap.current.toFixed(2)} A · ${Math.round(snap.soc * 100)}%`
      }
      if (check.id === 'c0') line = ok ? `RTT ${snap.rtt.C0 ?? '—'} ms` : 'C0 link down'
      if (check.id === 'c3') line = ok ? `Wheels ${snap.vl.toFixed(2)} / ${snap.vr.toFixed(2)} m/s` : 'C3 link down'
      if (!ok) failed += 1
      setRows((prev) => prev.map((row, index) => (index === i ? { ...row, state: ok ? 'pass' : 'fail', line } : row)))
    }
    robot.setHead({ yaw: 0, pitch: 4, roll: 0 })
    setSummary(failed === 0 ? 'All nine checks passed on the simulator.' : `${failed} check${failed === 1 ? '' : 's'} need a look.`)
    setRunning(false)
  }

  return (
    <Screen kicker="Built-in test" title="Diagnostics" back subtitle="Walks C0, D1, C2, C3, the three servos, the RS-422 links and the pack. Safe to run with nothing attached.">
      <Btn label={running ? 'Testing…' : 'Run self-test'} kind="solid" disabled={running} onPress={() => void run()} />
      <Body dim>{summary}</Body>
      {CHECKS.map((check, index) => {
        const row = rows[index]
        const color = row?.state === 'pass' ? accent : row?.state === 'fail' ? palette.danger : row?.state === 'run' ? palette.warn : palette.dim
        return (
          <Card key={check.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Kicker>{check.title}</Kicker>
              <Body style={{ color }}>{row?.state ?? 'wait'}</Body>
            </View>
            <Body dim>{row?.line}</Body>
          </Card>
        )
      })}
    </Screen>
  )
}
