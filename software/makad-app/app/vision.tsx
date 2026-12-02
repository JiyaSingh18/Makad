import { Component, useEffect, useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { robot } from '@/src/sim/robot'
import { Body, Btn, Card, Kicker, Screen } from '@/src/ui/kit'
import { Eyes } from '@/src/ui/Eyes'
import { hexAlpha, palette, useTheme } from '@/src/ui/theme'

class Boundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }
  componentDidCatch(): void {
    this.props.onFail()
  }
  render() {
    if (this.state.failed) return null
    return this.props.children
  }
}

function Tracker({ onOpen }: { onOpen: () => void }) {
  const { accent } = useTheme()
  const [box, setBox] = useState({ x: 0, y: 0 })
  useEffect(() => {
    robot.setFace('on')
    const id = setInterval(() => {
      const t = Date.now() / 1000
      const x = Math.sin(t * 0.7) * 0.75
      const y = Math.cos(t * 0.45) * 0.4
      setBox({ x, y })
      robot.setFaceGaze(x, -y)
    }, 90)
    return () => {
      clearInterval(id)
      robot.setFace('off')
    }
  }, [])
  const left = 50 + box.x * 30
  const top = 42 + box.y * 22
  return (
    <Card>
      <Kicker>Simulated track</Kicker>
      <View style={{ height: 280, borderRadius: 16, backgroundColor: '#050605', overflow: 'hidden' }}>
        <View
          style={{
            position: 'absolute',
            left: `${left}%`,
            top: `${top}%`,
            width: 88,
            height: 112,
            marginLeft: -44,
            marginTop: -56,
            borderRadius: 16,
            borderWidth: 2,
            borderColor: accent,
            backgroundColor: hexAlpha(accent, 0.12),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: hexAlpha(accent, 0.8) }} />
        </View>
        <View style={{ position: 'absolute', left: 10, bottom: 10 }}>
          <Body dim>FACE · SIM · {((1.4 - box.y * 0.25)).toFixed(2)} m</Body>
        </View>
      </View>
      <Body dim>The head camera is a Pi Camera Module 3 Wide. This preview stands in so the panel can see tracking with no robot attached. Denying the phone camera does not close the screen.</Body>
      <Btn label="Open phone camera" kind="solid" onPress={onOpen} />
    </Card>
  )
}

export default function VisionScreen() {
  const [live, setLive] = useState(false)
  const [Gate, setGate] = useState<((props: { onClose: () => void }) => ReactNode) | null>(null)
  const [message, setMessage] = useState('')

  const open = async () => {
    try {
      const mod = await import('@/src/vision/CameraGate')
      setGate(() => mod.CameraGate)
      setLive(true)
      setMessage('')
    } catch {
      setLive(false)
      setMessage('The camera module did not load. Staying on the simulated tracker.')
    }
  }

  return (
    <Screen kicker="Head camera" title="Vision" back subtitle="Face tracking for the demo. The simulator keeps the eyes pointed at the box.">
      <Eyes height={150} />
      {message ? <Body dim>{message}</Body> : null}
      {live && Gate ? (
        <Boundary onFail={() => { setLive(false); setMessage('The camera preview failed. The simulated tracker is still here.') }}>
          <Gate onClose={() => setLive(false)} />
        </Boundary>
      ) : (
        <Tracker onOpen={() => void open()} />
      )}
      {live ? <Btn label="Back to simulator" onPress={() => setLive(false)} /> : null}
      <Body dim style={{ color: palette.muted }}>No model is downloaded. If a browser FaceDetector exists it is not required for this view.</Body>
    </Screen>
  )
}
