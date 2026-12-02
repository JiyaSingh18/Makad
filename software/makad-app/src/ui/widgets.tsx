import { useRef, useState } from 'react'
import { PanResponder, Text, View } from 'react-native'
import Svg, { Circle, G, Polygon, Polyline, Rect } from 'react-native-svg'
import { MAP, ROOM } from '../lib/kinematics'
import type { HistorySample } from '../types'
import { useRobot } from '../hooks/useRobot'
import { hexAlpha, palette, type, useTheme } from './theme'
import { haptic } from './haptics'
import { robot } from '../sim/robot'

export function Joystick() {
  const { accent, settings } = useTheme()
  const size = 176
  const radius = 58
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const origin = useRef({ x: 0, y: 0 })
  const armed = useRef(false)

  const place = (pageX: number, pageY: number, active: boolean) => {
    let dx = pageX - origin.current.x
    let dy = pageY - origin.current.y
    const mag = Math.hypot(dx, dy)
    if (mag > radius) {
      dx = (dx / mag) * radius
      dy = (dy / mag) * radius
    }
    let nx = dx / radius
    let ny = dy / radius
    if (!active || Math.hypot(nx, ny) < 0.12) {
      nx = 0
      ny = 0
      dx = 0
      dy = 0
    }
    if (active && !armed.current && Math.hypot(nx, ny) > 0.2) {
      armed.current = true
      void haptic(settings.haptics, 'medium')
    }
    if (!active) armed.current = false
    setKnob({ x: dx, y: dy })
    robot.setStick(nx, ny, active && (nx !== 0 || ny !== 0))
  }

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        origin.current = {
          x: e.nativeEvent.pageX - e.nativeEvent.locationX + size / 2,
          y: e.nativeEvent.pageY - e.nativeEvent.locationY + size / 2,
        }
        place(e.nativeEvent.pageX, e.nativeEvent.pageY, true)
      },
      onPanResponderMove: (e) => place(e.nativeEvent.pageX, e.nativeEvent.pageY, true),
      onPanResponderRelease: () => place(0, 0, false),
      onPanResponderTerminate: () => place(0, 0, false),
    }),
  ).current

  return (
    <View
      {...pan.panHandlers}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: '#0c100b',
        borderWidth: 1,
        borderColor: hexAlpha(accent, 0.35),
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
      }}
    >
      <View style={{ position: 'absolute', width: 2, height: size * 0.55, backgroundColor: hexAlpha(accent, 0.18) }} />
      <View style={{ position: 'absolute', height: 2, width: size * 0.55, backgroundColor: hexAlpha(accent, 0.18) }} />
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: accent,
          transform: [{ translateX: knob.x }, { translateY: knob.y }],
        }}
      />
    </View>
  )
}

export function FloorMap({ height = 230 }: { height?: number }) {
  const { accent } = useTheme()
  const snap = useRobot()
  const [box, setBox] = useState({ w: 1, h: height })
  const width = MAP.maxX - MAP.minX
  const mapH = MAP.maxY - MAP.minY
  const place = (locationX: number, locationY: number) => {
    const x = MAP.minX + (locationX / box.w) * width
    const y = MAP.maxY - (locationY / box.h) * mapH
    robot.setPerson(x, y)
  }
  const pts = snap.trail.map((p) => `${p.x},${-p.y}`).join(' ')
  return (
    <View
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={{ height, borderRadius: 18, overflow: 'hidden', backgroundColor: '#080a07', borderWidth: 1, borderColor: hexAlpha(accent, 0.2) }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`${MAP.minX} ${-MAP.maxY} ${width} ${mapH}`}
        onPress={(e) => {
          const loc = e.nativeEvent as { locationX?: number; locationY?: number }
          if (typeof loc.locationX === 'number' && typeof loc.locationY === 'number') place(loc.locationX, loc.locationY)
        }}
      >
        <Rect x={ROOM.minX} y={-ROOM.maxY} width={ROOM.maxX - ROOM.minX} height={ROOM.maxY - ROOM.minY} fill="#10140c" stroke={hexAlpha(accent, 0.35)} strokeWidth={0.03} rx={0.08} />
        {pts.length > 2 ? <Polyline points={pts} fill="none" stroke={hexAlpha(accent, 0.55)} strokeWidth={0.035} /> : null}
        <Circle cx={snap.personX} cy={-snap.personY} r={0.75} fill="none" stroke={hexAlpha(accent, 0.35)} strokeWidth={0.02} strokeDasharray="0.08 0.06" />
        <Circle cx={snap.personX} cy={-snap.personY} r={0.09} fill="#f4ffd4" />
        <G transform={`translate(${snap.x} ${-snap.y}) rotate(${(-snap.theta * 180) / Math.PI})`}>
          <Polygon points="0,-0.16 -0.1,0.12 0.1,0.12" fill={accent} />
        </G>
      </Svg>
    </View>
  )
}

export function Spark({
  samples,
  pick,
  label,
  format,
}: {
  samples: readonly HistorySample[]
  pick: (sample: HistorySample) => number
  label: string
  format: (value: number) => string
}) {
  const { accent, fontsReady } = useTheme()
  const [width, setWidth] = useState(120)
  const values = samples.map(pick)
  const latest = values.length ? values[values.length - 1] : 0
  const min = values.length ? Math.min(...values) : 0
  const max = values.length ? Math.max(...values) : 1
  const span = Math.max(0.001, max - min)
  const h = 64
  const points = values
    .map((v, i) => {
      const x = values.length === 1 ? width / 2 : (i / (values.length - 1)) * width
      const y = h - ((v - min) / span) * (h - 8) - 4
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: palette.muted, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', fontFamily: fontsReady ? type.displaySemi : undefined }}>{label}</Text>
        <Text style={{ color: palette.ink, fontVariant: ['tabular-nums'], fontFamily: fontsReady ? type.medium : undefined }}>{values.length ? format(latest) : '—'}</Text>
      </View>
      <Svg width="100%" height={h}>
        {points ? <Polyline points={points} fill="none" stroke={accent} strokeWidth={2} /> : null}
      </Svg>
    </View>
  )
}
