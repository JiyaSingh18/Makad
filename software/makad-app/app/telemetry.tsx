import { useState } from 'react'
import { View } from 'react-native'
import { formatClock, formatSpeed, formatTemp } from '@/src/lib/format'
import { useRobot } from '@/src/hooks/useRobot'
import { Body, Card, Kicker, Pill, Screen } from '@/src/ui/kit'
import { Spark } from '@/src/ui/widgets'
import { palette, useTheme } from '@/src/ui/theme'
import type { LogLevel } from '@/src/types'
import { LINK_INFO } from '@/src/types'

const FILTERS: { id: 'all' | LogLevel; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'info', label: 'Info' },
  { id: 'warn', label: 'Warn' },
  { id: 'cmd', label: 'Cmd' },
  { id: 'beep', label: 'Beep' },
]

export default function TelemetryScreen() {
  const snap = useRobot()
  const { settings } = useTheme()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all')
  const events = snap.events.filter((event) => filter === 'all' || event.level === filter)
  return (
    <Screen kicker="INA226 · RS-422" title="Telemetry" back subtitle="Live samples from the simulator. A real C0 socket overrides a field for about a second, then the preview resumes.">
      <Card>
        <Spark samples={snap.history} pick={(s) => s.voltage} label="Pack voltage" format={(v) => `${v.toFixed(2)} V`} />
        <Spark samples={snap.history} pick={(s) => s.current} label="Current" format={(v) => `${v.toFixed(2)} A`} />
      </Card>
      <Card>
        <Spark samples={snap.history} pick={(s) => s.tempYaw} label="Yaw temp" format={(v) => formatTemp(v, settings.units)} />
        <Spark samples={snap.history} pick={(s) => s.tempPitch} label="Pitch temp" format={(v) => formatTemp(v, settings.units)} />
        <Spark samples={snap.history} pick={(s) => s.tempRoll} label="Roll temp" format={(v) => formatTemp(v, settings.units)} />
      </Card>
      <Card>
        <Spark samples={snap.history} pick={(s) => s.vl} label="Left wheel" format={(v) => formatSpeed(v, settings.units)} />
        <Spark samples={snap.history} pick={(s) => s.vr} label="Right wheel" format={(v) => formatSpeed(v, settings.units)} />
      </Card>
      <Card>
        <Kicker>Links</Kicker>
        {LINK_INFO.map((link) => (
          <Body key={link.id}>
            {link.id} {link.name} · {snap.links[link.id]} · {snap.rtt[link.id] === null ? '—' : `${snap.rtt[link.id]} ms`}
          </Body>
        ))}
      </Card>
      <Card>
        <Kicker>Event log</Kicker>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {FILTERS.map((item) => (
            <Pill key={item.id} label={item.label} active={filter === item.id} onPress={() => setFilter(item.id)} />
          ))}
        </View>
        {events.length === 0 ? <Body dim>The log fills once the simulator wakes.</Body> : null}
        {events.slice(0, 24).map((event) => (
          <Body key={event.id} dim={event.level === 'info'} style={{ color: event.level === 'warn' ? palette.warn : event.level === 'cmd' ? palette.ink : palette.muted }}>
            {event.t ? formatClock(event.t) : '--'} · {event.text}
          </Body>
        ))}
      </Card>
    </Screen>
  )
}
