import { useEffect, useState } from 'react'
import { View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg'
import { eyeColor, type EyeShape } from '../lib/eyeColor'
import { robot } from '../sim/robot'
import type { Emotion, LedMode } from '../types'
import { hexAlpha, palette, useTheme } from './theme'

const HEART = 'M0,44 C-8,44 -54,10 -54,-22 C-54,-50 -24,-60 0,-34 C24,-60 54,-50 54,-22 C54,10 8,44 0,44 Z'

function body(emotion: Emotion, shape: EyeShape, side: 'left' | 'right', color: string) {
  if (emotion === 'happy') {
    return <Path d="M-78,18 Q0,-78 78,18" fill="none" stroke={color} strokeWidth={28} strokeLinecap="round" />
  }
  if (emotion === 'sad') {
    return <Path d="M-78,-10 Q0,70 78,-10" fill="none" stroke={color} strokeWidth={26} strokeLinecap="round" />
  }
  if (emotion === 'love') return <Path d={HEART} fill={color} />
  if (emotion === 'excited') return <Circle r={62} fill={color} />
  if (emotion === 'angry') {
    const d = side === 'left' ? 'M-74,-8 L70,-46 L70,42 L-74,22 Z' : 'M74,-8 L-70,-46 L-70,42 L74,22 Z'
    return <Path d={d} fill={color} />
  }
  if (shape === 'round') return <Ellipse rx={58} ry={70} fill={color} />
  if (shape === 'square') return <Rect x={-52} y={-68} width={104} height={136} rx={16} fill={color} />
  if (shape === 'almond') {
    return (
      <Path
        d={side === 'left' ? 'M-70,0 Q-20,-92 62,-8 Q10,88 -70,0 Z' : 'M70,0 Q20,-92 -62,-8 Q-10,88 70,0 Z'}
        fill={color}
      />
    )
  }
  const tall = emotion === 'curious'
  return <Rect x={tall ? -42 : -48} y={tall ? -86 : -74} width={tall ? 84 : 96} height={tall ? 168 : 148} rx={48} fill={color} />
}

function Eye({
  emotion,
  side,
  color,
  shape,
  gazeX,
  gazeY,
}: {
  emotion: Emotion
  side: 'left' | 'right'
  color: string
  shape: EyeShape
  gazeX: number
  gazeY: number
}) {
  const filled = emotion !== 'happy' && emotion !== 'sad'
  const curious = emotion === 'curious' && side === 'right'
  const px = gazeX * 10 + (curious ? 8 : 0)
  const py = gazeY * 16 + (emotion === 'sad' || emotion === 'sleepy' ? 10 : 0) + (curious ? -12 : 0)
  const pupil =
    emotion === 'angry' ? { rx: 22, ry: 6 } : emotion === 'excited' ? { rx: 14, ry: 14 } : emotion === 'sleepy' ? { rx: 14, ry: 18 } : { rx: 16, ry: curious ? 30 : 26 }
  return (
    <Svg width="46%" height="100%" viewBox="-110 -130 220 260">
      <Ellipse rx={90} ry={104} fill={color} opacity={0.08} />
      {emotion === 'angry' ? (
        <Path
          d={side === 'left' ? 'M-70,-96 L62,-116' : 'M-62,-116 L70,-96'}
          stroke={color}
          strokeWidth={8}
          strokeLinecap="round"
        />
      ) : null}
      {emotion === 'curious' ? (
        <Path
          d={side === 'left' ? 'M-58,-102 Q0,-118 58,-98' : 'M-58,-122 Q0,-148 62,-112'}
          stroke={color}
          strokeWidth={7}
          strokeLinecap="round"
          fill="none"
        />
      ) : null}
      {body(emotion, shape, side, color)}
      {filled && emotion !== 'love' ? <Ellipse cx={px} cy={py} rx={pupil.rx} ry={pupil.ry} fill="#070807" /> : null}
      {filled ? <Ellipse cx={-18 - gazeX * 3} cy={-34} rx={11} ry={6} fill="#f4ffd4" opacity={0.55} /> : null}
    </Svg>
  )
}

export function Eyes({ height = 230 }: { height?: number }) {
  const { settings, accent } = useTheme()
  const gazeX = useSharedValue(0)
  const gazeY = useSharedValue(0.2)
  const blink = useSharedValue(1)
  const vibe = useSharedValue(0)
  const bounce = useSharedValue(0)
  const clock = useSharedValue(0)
  const scale = useSharedValue(settings.eyeScale)
  const [emotion, setEmotion] = useState<Emotion>('sleepy')
  const [led, setLed] = useState<LedMode>('idle')

  useEffect(() => {
    scale.value = settings.eyeScale
  }, [scale, settings.eyeScale])

  useEffect(() => {
    clock.value = withRepeat(withTiming(Math.PI * 2, { duration: 900, easing: Easing.linear }), -1, false)
    return robot.subscribe(() => {
      const s = robot.get()
      gazeX.value = s.gazeX
      gazeY.value = s.gazeY
      blink.value = s.blink
      vibe.value = s.vibe
      bounce.value = s.emotion === 'excited' ? 1 : 0
      setEmotion((prev) => (prev === s.emotion ? prev : s.emotion))
      setLed((prev) => (prev === s.led ? prev : s.led))
    })
  }, [blink, bounce, clock, gazeX, gazeY, vibe])

  const motion = useAnimatedStyle(() => ({
    transform: [
      { translateX: gazeX.value * 10 },
      { translateY: gazeY.value * 8 + bounce.value * Math.sin(clock.value) * 7 },
      { scale: scale.value },
      { scaleY: Math.max(0.07, (1 - Math.min(1, blink.value) * 0.92) * (1 + vibe.value * 0.12)) },
    ],
  }))

  const color = settings.eyeColor ?? eyeColor(emotion)
  const ledColor = led === 'alert' ? palette.danger : led === 'warn' ? palette.warn : led === 'listen' ? '#7EE0FF' : accent

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={`${emotion} eyes`}
      style={{
        height,
        borderRadius: 22,
        backgroundColor: '#050605',
        borderWidth: 1,
        borderColor: hexAlpha(accent, 0.28),
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ position: 'absolute', top: 12, right: 14, width: 8, height: 8, borderRadius: 4, backgroundColor: ledColor }} />
      <Animated.View
        style={[
          { width: '100%', height: '78%', flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center' },
          motion,
        ]}
      >
        <Eye emotion={emotion} side="left" color={color} shape={settings.eyeShape} gazeX={0} gazeY={0} />
        <Eye emotion={emotion} side="right" color={color} shape={settings.eyeShape} gazeX={0} gazeY={0} />
      </Animated.View>
    </View>
  )
}
