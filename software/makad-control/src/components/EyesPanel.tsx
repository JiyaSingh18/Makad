import { useEffect, useRef } from 'react'
import { EMOTIONS } from '../types.ts'
import { cls } from '../lib/format.ts'
import { robot } from '../sim/robot.ts'
import { useRobot } from '../hooks/useRobot.ts'
import { EyesScreen } from './Eyes.tsx'

const FACE_HINT: Record<string, string> = {
  off: 'Optional. This browser’s face detector is used when it exists. Otherwise the eyes follow the pointer.',
  'no-detector': 'No face detector in this browser. The eyes are following the pointer.',
  denied: 'Camera permission blocked. The eyes are following the pointer.',
  unavailable: 'No camera found. The eyes are following the pointer.',
  on: 'Tracking a face in the camera.',
}

export default function EyesPanel() {
  const snap = useRobot()
  const screenRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const stopRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const el = screenRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.width < 1 || rect.height < 1) return
      const x = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)
      const y = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)
      robot.setPointerGaze(x, y)
    }
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  useEffect(() => () => stopRef.current?.(), [])

  const stopFace = () => {
    stopRef.current?.()
    stopRef.current = null
    const video = videoRef.current
    const stream = video?.srcObject
    if (stream instanceof MediaStream) stream.getTracks().forEach((track) => track.stop())
    if (video) video.srcObject = null
    if (snap.face === 'on') robot.setFace('off')
  }

  const startFace = async () => {
    if (snap.face === 'on') {
      stopFace()
      return
    }
    if (!window.FaceDetector || !navigator.mediaDevices?.getUserMedia) {
      robot.setFace('no-detector')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } },
        audio: false,
      })
      const video = videoRef.current
      if (!video) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      video.srcObject = stream
      await video.play()
      const detector = new window.FaceDetector()
      let alive = true
      stopRef.current = () => {
        alive = false
      }
      robot.setFace('on')
      const loop = async () => {
        if (!alive) return
        try {
          if (video.videoWidth > 0) {
            const faces = await detector.detect(video)
            const face = faces[0]
            if (face) {
              const box = face.boundingBox
              const cx = (box.x + box.width / 2) / video.videoWidth
              const cy = (box.y + box.height / 2) / video.videoHeight
              robot.setFaceGaze(-(cx * 2 - 1), cy * 2 - 1)
            }
          }
        } catch {
          robot.setFace('no-detector')
          stopFace()
          return
        }
        if (alive) window.setTimeout(() => void loop(), 120)
      }
      void loop()
    } catch (error) {
      const name = error instanceof DOMException ? error.name : ''
      robot.setFace(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'unavailable')
    }
  }

  const phase = snap.wall / 1000
  const ledKey = snap.led === 'ack' || snap.led === 'alert' ? snap.ledTick : snap.led

  return (
    <section className="card panel-eyes">
      <div className="card-h">
        <h2>Eyes</h2>
        <span>{snap.booting > 0.2 ? 'Waking' : snap.emotion}</span>
      </div>
      <div className="screen-fit" ref={screenRef}>
        <div className="bezel">
          <i className="screw tl" />
          <i className="screw tr" />
          <i className="screw bl" />
          <i className="screw br" />
          <div className="lcd">
            <EyesScreen
              emotion={snap.emotion}
              gazeX={snap.gazeX}
              gazeY={snap.gazeY}
              blink={snap.blink}
              vibe={snap.vibe}
              phase={phase}
            />
            <div className="scan" />
            <div className="vignette" />
            <video ref={videoRef} className={cls('cam-preview', snap.face === 'on' && 'on')} muted playsInline />
          </div>
          <div className="cam-row">
            <span>D1 · ESP32-S3 · 4.3″</span>
            <span className="cam-bits">
              <i key={ledKey} className={cls('led', snap.led)} title={`Status LED · ${snap.led}`} />
              <i className="lens" title="Pi Camera 3 Wide" />
            </span>
          </div>
        </div>
      </div>
      <div className="emotion-row">
        {EMOTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={cls('emo', snap.emotion === item.id && 'active')}
            onClick={() => robot.setEmotion(item.id)}
            aria-pressed={snap.emotion === item.id}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="face-row">
        <button type="button" className={cls('btn', snap.face === 'on' && 'active')} onClick={() => void startFace()} aria-pressed={snap.face === 'on'}>
          {snap.face === 'on' ? 'Stop face track' : 'Track face'}
        </button>
        <p>{FACE_HINT[snap.face]}</p>
      </div>
    </section>
  )
}
