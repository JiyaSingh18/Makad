import { CameraView, useCameraPermissions } from 'expo-camera'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { Btn, Body, Kicker } from '../ui/kit'
import { hexAlpha, palette, useTheme } from '../ui/theme'

export function CameraGate({ onClose }: { onClose: () => void }) {
  const { accent } = useTheme()
  const [permission, requestPermission] = useCameraPermissions()
  const [failed, setFailed] = useState(false)
  const [box, setBox] = useState({ x: 0.1, y: 0 })

  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now() / 1000
      setBox({ x: Math.sin(t * 0.8) * 0.55, y: Math.cos(t * 0.55) * 0.35 })
    }, 80)
    return () => clearInterval(id)
  }, [])

  if (failed || !permission) {
    return (
      <View style={{ gap: 10 }}>
        <Body>Checking the camera. If this stalls, the simulated tracker stays available.</Body>
        <Btn label="Back to simulator" onPress={onClose} />
      </View>
    )
  }

  if (!permission.granted) {
    return (
      <View style={{ gap: 10 }}>
        <Kicker>Camera</Kicker>
        <Body>
          {permission.canAskAgain
            ? 'The phone camera is optional. Denying it leaves the simulated face tracker running.'
            : 'Camera permission is blocked. The simulated tracker is still the demo path.'}
        </Body>
        {permission.canAskAgain ? <Btn label="Allow camera" kind="solid" onPress={() => void requestPermission().catch(() => setFailed(true))} /> : null}
        <Btn label="Back to simulator" onPress={onClose} />
      </View>
    )
  }

  const left = 50 + box.x * 28
  const top = 38 + box.y * 24

  return (
    <View style={{ height: 360, borderRadius: 18, overflow: 'hidden', backgroundColor: '#000' }}>
      <CameraView
        style={{ flex: 1 }}
        facing="front"
        onMountError={() => {
          setFailed(true)
          onClose()
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: `${left}%`,
          top: `${top}%`,
          width: 96,
          height: 120,
          marginLeft: -48,
          marginTop: -60,
          borderWidth: 2,
          borderColor: accent,
          borderRadius: 12,
          backgroundColor: hexAlpha(accent, 0.08),
        }}
      />
      <View style={{ position: 'absolute', left: 10, bottom: 10, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
        <Body style={{ color: palette.ink, fontSize: 12 }}>Estimated overlay · head camera is on the robot</Body>
      </View>
    </View>
  )
}
