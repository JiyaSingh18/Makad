import { useEffect, useState } from 'react'
import { TextInput, View } from 'react-native'
import { EMOTIONS, type Emotion } from '@/src/types'
import type { BeepId } from '@/src/lib/audio'
import { SOUNDBOARD } from '@/src/lib/audio'
import {
  PRESETS,
  loadRoutines,
  nid,
  saveRoutines,
  stepLabel,
  type Routine,
  type RoutineStep,
} from '@/src/lib/routines'
import { cancelRoutine, runRoutine } from '@/src/lib/routineRunner'
import { Body, Btn, Card, Kicker, Pill, Screen } from '@/src/ui/kit'
import { hexAlpha, palette, type, useTheme } from '@/src/ui/theme'

function freshStep(kind: RoutineStep['type']): RoutineStep {
  const id = nid()
  switch (kind) {
    case 'look':
      return { id, type: 'look', yaw: -20, pitch: 8, roll: 0 }
    case 'move':
      return { id, type: 'move', linear: 0.3, seconds: 1 }
    case 'turn':
      return { id, type: 'turn', dir: 'left' }
    case 'emote':
      return { id, type: 'emote', emotion: 'happy' }
    case 'beep':
      return { id, type: 'beep', beep: 'ack' }
    case 'wait':
      return { id, type: 'wait', seconds: 0.8 }
    case 'mode':
      return { id, type: 'mode', mode: 'come_here' }
    default: {
      const never: never = kind
      return never
    }
  }
}

export default function RoutinesScreen() {
  const { accent, fontsReady } = useTheme()
  const [user, setUser] = useState<Routine[]>([])
  const [selected, setSelected] = useState(PRESETS[0].id)
  const [cursor, setCursor] = useState<number | null>(null)
  const [running, setRunning] = useState(false)
  const all = [...PRESETS, ...user]
  const routine = all.find((item) => item.id === selected) ?? PRESETS[0]

  useEffect(() => {
    void loadRoutines().then(setUser)
  }, [])

  const persist = (next: Routine[]) => {
    setUser(next)
    void saveRoutines(next)
  }

  const mutate = (recipe: (steps: RoutineStep[]) => RoutineStep[]) => {
    if (routine.builtIn) return
    persist(user.map((item) => (item.id === routine.id ? { ...item, steps: recipe(item.steps) } : item)))
  }

  const copyPreset = () => {
    const copy: Routine = {
      id: nid(),
      name: `${routine.name} copy`,
      steps: routine.steps.map((step) => ({ ...step, id: nid() })),
    }
    persist([...user, copy])
    setSelected(copy.id)
  }

  const create = () => {
    const next: Routine = { id: nid(), name: 'New routine', steps: [freshStep('emote'), freshStep('beep')] }
    persist([...user, next])
    setSelected(next.id)
  }

  const play = async () => {
    setRunning(true)
    await runRoutine(routine, setCursor)
    setRunning(false)
  }

  return (
    <Screen kicker="Sequences" title="Routines" back subtitle="Chain actions and run them on the simulator. Copies are stored on this phone.">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {all.map((item) => (
          <Pill key={item.id} label={item.name} active={item.id === routine.id} onPress={() => setSelected(item.id)} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Btn label={running ? 'Running' : 'Run'} kind="solid" disabled={running || routine.steps.length === 0} onPress={() => void play()} />
        </View>
        <View style={{ flex: 1 }}>
          <Btn
            label="Stop"
            kind="danger"
            onPress={() => {
              cancelRoutine()
              setRunning(false)
              setCursor(null)
            }}
          />
        </View>
      </View>
      <Card>
        <Kicker>{routine.builtIn ? 'Built in' : 'Saved on device'}</Kicker>
        {routine.steps.map((step, index) => (
          <View key={step.id} style={{ paddingVertical: 6, borderTopWidth: index === 0 ? 0 : 1, borderTopColor: hexAlpha(accent, 0.12) }}>
            <Body style={{ color: cursor === index ? accent : palette.ink }}>{index + 1}. {stepLabel(step)}</Body>
          </View>
        ))}
        {routine.steps.length === 0 ? <Body dim>Add a step.</Body> : null}
      </Card>
      {routine.builtIn ? (
        <Btn label="Save a copy to edit" onPress={copyPreset} />
      ) : (
        <Card>
          <Kicker>Edit</Kicker>
          <TextInput
            value={routine.name}
            onChangeText={(name) => persist(user.map((item) => (item.id === routine.id ? { ...item, name } : item)))}
            style={{ color: palette.ink, borderBottomWidth: 1, borderBottomColor: hexAlpha(accent, 0.3), fontFamily: fontsReady ? type.displaySemi : undefined, fontSize: 18, paddingVertical: 6 }}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(['look', 'move', 'turn', 'emote', 'beep', 'wait', 'mode'] as const).map((kind) => (
              <Pill key={kind} label={kind} onPress={() => mutate((steps) => [...steps, freshStep(kind)])} />
            ))}
          </View>
          <Body dim>Last step</Body>
          <StepEditor
            step={routine.steps[routine.steps.length - 1]}
            onChange={(step) => mutate((steps) => steps.map((item, index) => (index === steps.length - 1 ? step : item)))}
          />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Btn label="Drop last" onPress={() => mutate((steps) => steps.slice(0, -1))} />
            </View>
            <View style={{ flex: 1 }}>
              <Btn label="Delete routine" kind="danger" onPress={() => { persist(user.filter((item) => item.id !== routine.id)); setSelected(PRESETS[0].id) }} />
            </View>
          </View>
        </Card>
      )}
      <Btn label="New routine" onPress={create} />
    </Screen>
  )
}

function StepEditor({ step, onChange }: { step: RoutineStep | undefined; onChange: (step: RoutineStep) => void }) {
  if (!step) return null
  if (step.type === 'look') {
    return (
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Pill label="Ahead" onPress={() => onChange({ ...step, yaw: 0, pitch: 0, roll: 0 })} />
          <Pill label="Left" onPress={() => onChange({ ...step, yaw: -40 })} />
          <Pill label="Right" onPress={() => onChange({ ...step, yaw: 40 })} />
          <Pill label="Up" onPress={() => onChange({ ...step, pitch: 18 })} />
        </View>
      </View>
    )
  }
  if (step.type === 'move') {
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Pill label="Forward" onPress={() => onChange({ ...step, linear: 0.35, seconds: 1 })} />
        <Pill label="Back" onPress={() => onChange({ ...step, linear: -0.25, seconds: 0.8 })} />
      </View>
    )
  }
  if (step.type === 'turn') {
    return (
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pill label="Left" active={step.dir === 'left'} onPress={() => onChange({ ...step, dir: 'left' })} />
        <Pill label="Right" active={step.dir === 'right'} onPress={() => onChange({ ...step, dir: 'right' })} />
      </View>
    )
  }
  if (step.type === 'emote') {
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {EMOTIONS.map((emotion) => (
          <Pill key={emotion.id} label={emotion.label} active={step.emotion === emotion.id} onPress={() => onChange({ ...step, emotion: emotion.id as Emotion })} />
        ))}
      </View>
    )
  }
  if (step.type === 'beep') {
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {SOUNDBOARD.slice(0, 8).map((beep) => (
          <Pill key={beep.id} label={beep.label} active={step.beep === beep.id} onPress={() => onChange({ ...step, beep: beep.id as BeepId })} />
        ))}
      </View>
    )
  }
  if (step.type === 'wait') {
    return (
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[0.4, 0.8, 1.5, 3].map((seconds) => (
          <Pill key={seconds} label={`${seconds}s`} active={step.seconds === seconds} onPress={() => onChange({ ...step, seconds })} />
        ))}
      </View>
    )
  }
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {(['come_here', 'follow', 'patrol', 'dance', 'stop'] as const).map((mode) => (
        <Pill key={mode} label={mode.replace('_', ' ')} active={step.mode === mode} onPress={() => onChange({ ...step, mode })} />
      ))}
    </View>
  )
}
