import { useRef, useState } from 'react'
import { TextInput, View } from 'react-native'
import * as Speech from 'expo-speech'
import { useRobot } from '@/src/hooks/useRobot'
import { robot } from '@/src/sim/robot'
import { Body, Btn, Card, Kicker, Pill, Screen } from '@/src/ui/kit'
import { hexAlpha, palette, type, useTheme } from '@/src/ui/theme'

const SUGGESTIONS = [
  'what time is it',
  'who are you',
  'come here',
  'follow me',
  'patrol the room',
  'do a little dance',
  'set a timer for 15 seconds',
  'set an alarm for 7:30',
  'look left',
  'be happy',
  'how is the battery',
]

type Rec = {
  lang: string
  interimResults: boolean
  start: () => void
  stop: () => void
  onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
}

export default function TalkScreen() {
  const snap = useRobot()
  const { settings, update, accent, fontsReady } = useTheme()
  const [draft, setDraft] = useState('')
  const [note, setNote] = useState('Typed commands run immediately. The microphone listens only after M4, M4K4, or Makad.')
  const recRef = useRef<Rec | null>(null)

  const speak = (text: string) => {
    if (!settings.speak || !text) return
    try {
      Speech.speak(text, { pitch: 1.04, rate: 0.98 })
    } catch {
      setNote('Speech output is not available on this device.')
    }
  }

  const send = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    robot.submit(trimmed)
    setDraft('')
    speak(robot.get().reply)
  }

  const toggleMic = () => {
    if (snap.listening) {
      recRef.current?.stop()
      robot.setListening(false)
      return
    }
    const host = globalThis as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }
    const Ctor = host.SpeechRecognition ?? host.webkitSpeechRecognition
    if (!Ctor) {
      setNote('This device has no speech recognizer. Type the command — that path always works.')
      return
    }
    try {
      const rec = new Ctor()
      rec.lang = 'en-US'
      rec.interimResults = true
      rec.onresult = (event) => {
        let finalText = ''
        let interim = ''
        for (let i = 0; i < event.results.length; i++) {
          const row = event.results[i]
          if (row?.isFinal) finalText += row[0]?.transcript ?? ''
          else interim += row[0]?.transcript ?? ''
        }
        if (interim) robot.setInterim(interim)
        if (finalText.trim()) {
          robot.hear(finalText)
          speak(robot.get().reply)
        }
      }
      rec.onerror = () => {
        robot.setListening(false)
        setNote('The recognizer stopped. Typed commands are still live.')
      }
      rec.onend = () => robot.setListening(false)
      recRef.current = rec
      rec.start()
      robot.setListening(true)
      setNote('Listening. Start with M4, M4K4, or Makad.')
    } catch {
      setNote('Speech recognition could not start. Type the command instead.')
      robot.setListening(false)
    }
  }

  return (
    <Screen kicker="C0 · behaviour" title="Talk" subtitle="The same grammar as the web console. Wake words are required only for the microphone.">
      <Card>
        <Kicker>Makad</Kicker>
        <Body>{snap.reply || 'Say something. I answer in beeps and a short line.'}</Body>
        <Body dim>{snap.beepLine}</Body>
        {snap.aside ? <Body dim>{snap.aside}</Body> : null}
        {snap.heard ? <Body dim>Heard: {snap.heard}</Body> : null}
        {snap.interim ? <Body dim>…{snap.interim}</Body> : null}
      </Card>
      <TextInput
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={() => send(draft)}
        placeholder="come here"
        placeholderTextColor={palette.dim}
        style={{
          borderWidth: 1,
          borderColor: hexAlpha(accent, 0.35),
          borderRadius: 14,
          paddingHorizontal: 14,
          paddingVertical: 12,
          color: palette.ink,
          fontFamily: fontsReady ? type.body : undefined,
          fontSize: 16,
        }}
        returnKeyType="send"
      />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Btn label="Send" kind="solid" onPress={() => send(draft)} />
        </View>
        <View style={{ flex: 1 }}>
          <Btn label={snap.listening ? 'Stop mic' : 'Mic'} onPress={toggleMic} />
        </View>
      </View>
      <Body dim>{note}</Body>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {SUGGESTIONS.map((line) => (
          <Pill key={line} label={line} onPress={() => send(line)} />
        ))}
      </View>
      <Card>
        <Kicker>Voice</Kicker>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Pill label={settings.speak ? 'Speak replies' : 'Replies silent'} active={settings.speak} onPress={() => update({ speak: !settings.speak })} />
          <Pill label="Speak last line" onPress={() => speak(snap.reply || 'M4K4-D. Friends call me Makad.')} />
        </View>
      </Card>
    </Screen>
  )
}
