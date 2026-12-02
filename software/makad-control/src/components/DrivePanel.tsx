import { useRef, type PointerEvent } from 'react'
import { COME_STOP, FOLLOW_GAP, MAP, ROOM, V_MAX, wheelRpm } from '../lib/kinematics.ts'
import { cls } from '../lib/format.ts'
import { robot } from '../sim/robot.ts'
import { useRobot } from '../hooks/useRobot.ts'
import type { DriveMode } from '../types.ts'

const VB = { w: 400, h: 300 }
const MODE_LABEL: Record<DriveMode, string> = {
  manual: 'Manual',
  come_here: 'Come here',
  follow: 'Follow',
  dance: 'Spin',
}

function sx(x: number): number {
  return ((x - MAP.minX) / (MAP.maxX - MAP.minX)) * VB.w
}
function sy(y: number): number {
  return ((MAP.maxY - y) / (MAP.maxY - MAP.minY)) * VB.h
}

function worldFrom(event: PointerEvent<SVGSVGElement>): { x: number; y: number } | null {
  const svg = event.currentTarget
  const point = svg.createSVGPoint()
  point.x = event.clientX
  point.y = event.clientY
  const ctm = svg.getScreenCTM()
  if (!ctm) return null
  const local = point.matrixTransform(ctm.inverse())
  return {
    x: MAP.minX + (local.x / VB.w) * (MAP.maxX - MAP.minX),
    y: MAP.maxY - (local.y / VB.h) * (MAP.maxY - MAP.minY),
  }
}

function Joystick() {
  const snap = useRobot()
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef(false)
  const radius = 42

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const dx = event.clientX - (rect.left + rect.width / 2)
    const dy = event.clientY - (rect.top + rect.height / 2)
    const max = rect.width / 2 - 18
    const mag = Math.hypot(dx, dy) || 1
    const scale = mag > max ? max / mag : 1
    robot.setStick((dx * scale) / max, (dy * scale) / max, true)
  }

  return (
    <div
      className="joy"
      ref={ref}
      role="application"
      aria-label="Drive joystick. Drag to steer. W A S D and arrows also drive."
      onPointerDown={(event) => {
        drag.current = true
        event.currentTarget.setPointerCapture(event.pointerId)
        move(event)
      }}
      onPointerMove={(event) => {
        if (drag.current) move(event)
      }}
      onPointerUp={() => {
        drag.current = false
        robot.setStick(0, 0, false)
      }}
      onPointerCancel={() => {
        drag.current = false
        robot.setStick(0, 0, false)
      }}
    >
      <span className="knob" style={{ transform: `translate(${snap.inputX * radius}px, ${snap.inputY * radius}px)` }} />
    </div>
  )
}

function PadButton({ name, label, pressed, className }: { name: 'f' | 'b' | 'l' | 'r'; label: string; pressed: boolean; className: string }) {
  return (
    <button
      type="button"
      className={cls('pad', className, pressed && 'active')}
      aria-label={label}
      aria-pressed={pressed}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        robot.setKey(name, true)
      }}
      onPointerUp={() => robot.setKey(name, false)}
      onPointerCancel={() => robot.setKey(name, false)}
    >
      {label}
    </button>
  )
}

export default function DrivePanel() {
  const snap = useRobot()
  const dragging = useRef(false)
  const speed = Math.abs(snap.linear)
  const capped = speed >= V_MAX - 0.01
  const trail = snap.trail.map((point) => `${sx(point.x).toFixed(1)},${sy(point.y).toFixed(1)}`).join(' ')
  const wall = {
    x: sx(ROOM.minX - 0.12),
    y: sy(ROOM.maxY + 0.12),
    w: sx(ROOM.maxX + 0.12) - sx(ROOM.minX - 0.12),
    h: sy(ROOM.minY - 0.12) - sy(ROOM.maxY + 0.12),
  }

  return (
    <section className="card panel-drive">
      <div className="card-h">
        <h2>Drive</h2>
        <span className={cls('num', capped && 'hot')}>
          {speed.toFixed(2)} m/s · {MODE_LABEL[snap.mode]}
        </span>
      </div>
      <div className="drive-layout">
        <div className="map-wrap">
          <svg
            className="map"
            viewBox={`0 0 ${VB.w} ${VB.h}`}
            role="img"
            aria-label="Top-down floor. Drag to move yourself."
            onPointerDown={(event) => {
              event.preventDefault()
              dragging.current = true
              event.currentTarget.setPointerCapture(event.pointerId)
              const point = worldFrom(event)
              if (point) robot.setPerson(point.x, point.y)
            }}
            onPointerMove={(event) => {
              if (!dragging.current) return
              const point = worldFrom(event)
              if (point) robot.setPerson(point.x, point.y)
            }}
            onPointerUp={() => {
              dragging.current = false
            }}
          >
            <rect className="floor" x="8" y="8" width="384" height="284" rx="16" />
            <rect className="wall" x={wall.x} y={wall.y} width={wall.w} height={wall.h} rx="10" />
            {Array.from({ length: 7 }, (_, index) => (
              <line key={`v${index}`} className="grid" x1={sx(-2 + index * 0.5)} y1="18" x2={sx(-2 + index * 0.5)} y2="282" />
            ))}
            {Array.from({ length: 5 }, (_, index) => (
              <line key={`h${index}`} className="grid" y1={sy(1.5 - index * 0.5)} x1="18" y2={sy(1.5 - index * 0.5)} x2="382" />
            ))}
            <polyline className="trail" points={trail} />
            {snap.mode === 'come_here' ? (
              <circle className="range" cx={sx(snap.personX)} cy={sy(snap.personY)} r={(COME_STOP / 4) * VB.w} />
            ) : null}
            {snap.mode === 'follow' ? (
              <circle className="range soft" cx={sx(snap.personX)} cy={sy(snap.personY)} r={(FOLLOW_GAP / 4) * VB.w} />
            ) : null}
            <g className="you" transform={`translate(${sx(snap.personX)} ${sy(snap.personY)}) scale(1.25)`}>
              <circle r="11" />
              <circle r="3.5" />
              <text y="-16">you</text>
            </g>
            <g className="bot" transform={`translate(${sx(snap.x)} ${sy(snap.y)}) rotate(${(-snap.theta * 180) / Math.PI}) scale(1.65)`}>
              <rect className="wheel" x="-18" y="-11" width="5" height="22" rx="1.5" />
              <rect className="wheel" x="13" y="-11" width="5" height="22" rx="1.5" />
              <rect className="body" x="-12" y="-13" width="24" height="28" rx="7" />
              <path className="nose" d="M0,-16 L-4,-10 L4,-10 Z" />
              <circle className="dome" cx="0" cy="-4" r="6.5" />
              <rect className="dot" x="-4.2" y="-6.2" width="2.2" height="4.2" rx="1" />
              <rect className="dot" x="2" y="-6.2" width="2.2" height="4.2" rx="1" />
            </g>
            <line className="scale" x1="24" y1="276" x2="124" y2="276" />
            <text className="scale-label" x="24" y="268">
              1 m
            </text>
          </svg>
          <p className="map-note">
            {snap.lost
              ? 'Target lost past 3 m. Makad stopped.'
              : snap.arrived
                ? `Holding ${snap.distance.toFixed(2)} m away.`
                : `Drag the floor to place yourself · ${snap.distance.toFixed(2)} m away`}
          </p>
        </div>
        <div className="drive-controls">
          <Joystick />
          <div className="dpad">
            <PadButton name="f" label="Forward" className="n" pressed={snap.inputY < -0.2} />
            <PadButton name="l" label="Left" className="w" pressed={snap.inputX < -0.2} />
            <button type="button" className="pad stop" onClick={() => robot.stop()}>
              Stop
            </button>
            <PadButton name="r" label="Right" className="e" pressed={snap.inputX > 0.2} />
            <PadButton name="b" label="Back" className="s" pressed={snap.inputY > 0.2} />
          </div>
          <div className="mode-col">
            <button type="button" className={cls('btn', snap.mode === 'come_here' && 'active')} aria-pressed={snap.mode === 'come_here'} onClick={() => robot.comeHere()}>
              Come here
            </button>
            <button type="button" className={cls('btn', snap.mode === 'follow' && 'active')} aria-pressed={snap.mode === 'follow'} onClick={() => robot.follow()}>
              Follow me
            </button>
            <button type="button" className={cls('btn', snap.mode === 'dance' && 'active')} aria-pressed={snap.mode === 'dance'} onClick={() => robot.dance()}>
              Dance
            </button>
          </div>
        </div>
      </div>
      <div className="drive-stats">
        <span>Cap {V_MAX.toFixed(1)} m/s</span>
        <span className="num">L {wheelRpm(snap.vl).toFixed(0)} rpm</span>
        <span className="num">R {wheelRpm(snap.vr).toFixed(0)} rpm</span>
        <span className="num">{((snap.angular * 180) / Math.PI).toFixed(0)}°/s</span>
        <span>WASD · space stops</span>
      </div>
    </section>
  )
}
