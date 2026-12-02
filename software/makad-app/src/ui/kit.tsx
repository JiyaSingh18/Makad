import { router } from 'expo-router'
import { useRef, useState, type ReactNode } from 'react'
import {
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { clamp } from '../lib/format'
import { haptic } from './haptics'
import { hexAlpha, palette, type, unlockAudio, useTheme } from './theme'

export function Mark({ size = 22, color }: { size?: number; color?: string }) {
  const { accent } = useTheme()
  const ink = color ?? accent
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <View style={{ width: size * 0.28, height: size * 0.72, borderRadius: size, backgroundColor: ink }} />
      <View style={{ width: size * 0.28, height: size * 0.72, borderRadius: size, backgroundColor: ink }} />
    </View>
  )
}

export function Kicker({ children }: { children: ReactNode }) {
  const { accent, fontsReady } = useTheme()
  return (
    <Text
      style={{
        color: accent,
        fontFamily: fontsReady ? type.displaySemi : undefined,
        fontSize: 11,
        letterSpacing: 1.6,
        textTransform: 'uppercase',
      }}
    >
      {children}
    </Text>
  )
}

export function Title({ children, size = 28 }: { children: ReactNode; size?: number }) {
  const { fontsReady } = useTheme()
  return (
    <Text
      style={{
        color: palette.ink,
        fontFamily: fontsReady ? type.display : undefined,
        fontSize: size,
        letterSpacing: 0.2,
      }}
    >
      {children}
    </Text>
  )
}

export function Body({ children, dim = false, style }: { children: ReactNode; dim?: boolean; style?: StyleProp<TextStyle> }) {
  const { fontsReady } = useTheme()
  return (
    <Text
      style={[
        {
          color: dim ? palette.muted : palette.ink,
          fontFamily: fontsReady ? type.body : undefined,
          fontSize: 15,
          lineHeight: 21,
        },
        style,
      ]}
    >
      {children}
    </Text>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { accent } = useTheme()
  return (
    <View
      style={[
        {
          backgroundColor: palette.bgRaised,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: hexAlpha(accent, 0.16),
          padding: 14,
          gap: 10,
        },
        style,
      ]}
    >
      {children}
    </View>
  )
}

export function Pill({
  label,
  active = false,
  tone = 'accent',
  onPress,
}: {
  label: string
  active?: boolean
  tone?: 'accent' | 'danger' | 'warn' | 'muted'
  onPress?: () => void
}) {
  const { accent, onAccent, fontsReady, settings } = useTheme()
  const color = tone === 'danger' ? palette.danger : tone === 'warn' ? palette.warn : tone === 'muted' ? palette.muted : accent
  const body = (
    <View
      style={{
        borderRadius: 99,
        borderWidth: 1,
        borderColor: active ? 'transparent' : hexAlpha(color, 0.55),
        backgroundColor: active ? color : 'transparent',
        paddingHorizontal: 12,
        paddingVertical: 6,
      }}
    >
      <Text
        style={{
          color: active ? onAccent : color,
          fontFamily: fontsReady ? type.displaySemi : undefined,
          fontSize: 11,
          letterSpacing: 1.1,
          textTransform: 'uppercase',
        }}
      >
        {label}
      </Text>
    </View>
  )
  if (!onPress) return body
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        unlockAudio()
        void haptic(settings.haptics, 'select')
        onPress()
      }}
    >
      {body}
    </Pressable>
  )
}

export function Btn({
  label,
  onPress,
  kind = 'ghost',
  disabled = false,
}: {
  label: string
  onPress: () => void
  kind?: 'solid' | 'ghost' | 'danger'
  disabled?: boolean
}) {
  const { accent, onAccent, fontsReady, settings } = useTheme()
  const solid = kind === 'solid'
  const danger = kind === 'danger'
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => {
        unlockAudio()
        void haptic(settings.haptics, solid ? 'medium' : 'light')
        onPress()
      }}
      style={({ pressed }) => ({
        opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
        backgroundColor: solid ? accent : 'transparent',
        borderColor: danger ? hexAlpha(palette.danger, 0.7) : hexAlpha(accent, 0.45),
        borderWidth: solid ? 0 : 1,
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 14,
        alignItems: 'center',
      })}
    >
      <Text
        style={{
          color: solid ? onAccent : danger ? palette.danger : palette.ink,
          fontFamily: fontsReady ? type.displaySemi : undefined,
          fontSize: 13,
          letterSpacing: 0.8,
          textTransform: 'uppercase',
        }}
      >
        {label}
      </Text>
    </Pressable>
  )
}

export function Slider({
  value,
  min,
  max,
  step = 0.01,
  onChange,
}: {
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
}) {
  const { accent } = useTheme()
  const width = useRef(1)
  const origin = useRef(0)
  const [track, setTrack] = useState(1)
  const apply = (pageX: number) => {
    const span = Math.max(1, width.current)
    const u = clamp((pageX - origin.current) / span, 0, 1)
    const raw = min + u * (max - min)
    const snapped = step > 0 ? Math.round(raw / step) * step : raw
    onChange(clamp(Number(snapped.toFixed(4)), min, max))
  }
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        origin.current = e.nativeEvent.pageX - e.nativeEvent.locationX
        apply(e.nativeEvent.pageX)
      },
      onPanResponderMove: (e) => apply(e.nativeEvent.pageX),
    }),
  ).current
  const u = clamp((value - min) / (max - min || 1), 0, 1)
  return (
    <View
      onLayout={(e) => {
        width.current = e.nativeEvent.layout.width
        setTrack(e.nativeEvent.layout.width)
      }}
      {...pan.panHandlers}
      style={{ height: 36, justifyContent: 'center' }}
    >
      <View style={{ height: 6, borderRadius: 99, backgroundColor: '#22281c', overflow: 'hidden' }}>
        <View style={{ width: Math.max(8, u * track), height: '100%', backgroundColor: accent }} />
      </View>
      <View
        style={{
          position: 'absolute',
          left: clamp(u * track - 9, 0, Math.max(0, track - 18)),
          width: 18,
          height: 18,
          borderRadius: 9,
          backgroundColor: accent,
        }}
      />
    </View>
  )
}

export function Screen({
  kicker,
  title,
  subtitle,
  back = false,
  scroll = true,
  children,
  footer,
}: {
  kicker?: string
  title: string
  subtitle?: string
  back?: boolean
  scroll?: boolean
  children: ReactNode
  footer?: ReactNode
}) {
  const insets = useSafeAreaInsets()
  const { fontsReady } = useTheme()
  const content = (
    <View style={{ padding: 16, gap: 12 }}>
      {children}
      <View style={{ height: 8 }} />
    </View>
  )
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        {back ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => {
              if (router.canGoBack()) router.back()
              else router.replace('/bay')
            }}
            style={styles.back}
          >
            <Text style={{ color: palette.ink, fontSize: 18, fontFamily: fontsReady ? type.display : undefined }}>‹</Text>
          </Pressable>
        ) : (
          <Mark size={26} />
        )}
        <View style={{ flex: 1, gap: 2 }}>
          {kicker ? <Kicker>{kicker}</Kicker> : null}
          <Title size={22}>{title}</Title>
        </View>
      </View>
      {subtitle ? (
        <Body dim style={{ paddingHorizontal: 16, marginBottom: 4 }}>
          {subtitle}
        </Body>
      ) : null}
      {scroll ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}>
          {content}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{content}</View>
      )}
      {footer}
    </View>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.bgRaised,
  },
})
