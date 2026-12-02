import { View } from 'react-native'
import { EMOTIONS } from '@/src/types'
import { EYE_SWATCHES, type EyeShape } from '@/src/lib/eyeColor'
import { BEEP_GLYPH, SOUNDBOARD } from '@/src/lib/audio'
import { useRobot } from '@/src/hooks/useRobot'
import { robot } from '@/src/sim/robot'
import { Body, Card, Kicker, Pill, Screen, Slider } from '@/src/ui/kit'
import { Eyes } from '@/src/ui/Eyes'
import { palette, useTheme } from '@/src/ui/theme'

const SHAPES: EyeShape[] = ['pill', 'round', 'square', 'almond']

export default function FaceScreen() {
  const snap = useRobot()
  const { settings, update, accent } = useTheme()
  return (
    <Screen kicker="D1 · eyes" title="Face" subtitle="Eight moods, a custom eye, and the astromech soundboard. Sounds are synthesized on the phone.">
      <Eyes height={210} />
      <Card>
        <Kicker>Mood</Kicker>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {EMOTIONS.map((emotion) => (
            <Pill key={emotion.id} label={emotion.label} active={snap.emotion === emotion.id} onPress={() => robot.setEmotion(emotion.id)} />
          ))}
        </View>
        <Body dim>{snap.reply}</Body>
      </Card>
      <Card>
        <Kicker>Eye designer</Kicker>
        <Body dim>Size {settings.eyeScale.toFixed(2)}</Body>
        <Slider min={0.75} max={1.35} step={0.05} value={settings.eyeScale} onChange={(eyeScale) => update({ eyeScale })} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SHAPES.map((shape) => (
            <Pill key={shape} label={shape} active={settings.eyeShape === shape} onPress={() => update({ eyeShape: shape })} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Pill label="Mood colour" active={settings.eyeColor === null} onPress={() => update({ eyeColor: null })} />
          {EYE_SWATCHES.map((swatch) => (
            <Pill key={swatch} label={swatch === accent ? 'Accent' : swatch.slice(1, 4)} active={settings.eyeColor === swatch} onPress={() => update({ eyeColor: swatch })} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(settings.eyeColor ? [settings.eyeColor] : ['#CDF505']).map((swatch) => (
            <View key={swatch} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: swatch, borderWidth: 1, borderColor: palette.ink }} />
          ))}
          <Body dim>Idle, sleepy and curious use the shape. Happy, sad, angry, love and excited keep their expression.</Body>
        </View>
      </Card>
      <Card>
        <Kicker>Soundboard</Kicker>
        <Body dim>{snap.beepLine || 'Tap a glyph. M4 answers in beeps, with a written line in the log.'}</Body>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SOUNDBOARD.map((beep) => (
            <Pill key={beep.id} label={beep.label} onPress={() => robot.beep(beep.id)} />
          ))}
        </View>
        <Body dim>{BEEP_GLYPH[snap.emotion === 'love' ? 'love' : 'ack']}</Body>
      </Card>
    </Screen>
  )
}
