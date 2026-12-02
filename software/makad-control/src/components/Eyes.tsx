import type { Emotion } from '../types.ts'
import { eyeColor } from '../lib/eyeColor.ts'

const HEART =
  'M0,44 C-8,44 -54,10 -54,-22 C-54,-50 -24,-60 0,-34 C24,-60 54,-50 54,-22 C54,10 8,44 0,44 Z'

export function EyeGlyph({
  emotion,
  gazeX,
  gazeY,
  blink,
  vibe,
  phase,
  side,
}: {
  emotion: Emotion
  gazeX: number
  gazeY: number
  blink: number
  vibe: number
  phase: number
  side: 'left' | 'right'
}) {
  const color = eyeColor(emotion)
  const bounce = emotion === 'excited' ? Math.sin(phase * 9 + (side === 'right' ? 0.5 : 0)) * 8 : 0
  const breath = 1 + Math.sin(phase * 1.5 + (side === 'left' ? 0 : 0.7)) * 0.015
  const pulse = 1 + vibe * 0.14
  let squash = breath
  if (emotion === 'angry') squash *= 0.78
  squash *= 1 - Math.min(1, blink) * 0.94
  const curious = emotion === 'curious'
  const gx = gazeX * 16 + (curious && side === 'right' ? 10 : 0)
  const gy = gazeY * 12 + bounce + (curious && side === 'right' ? -10 : 0)
  const px = gazeX * 16
  const py = gazeY * 22 + (emotion === 'sad' || emotion === 'sleepy' ? 12 : 0) + (curious ? -10 : 0)
  const filled = emotion !== 'happy' && emotion !== 'sad'
  const pupil = emotion === 'angry' ? { rx: 26, ry: 7 } : emotion === 'excited' ? { rx: 15, ry: 15 } : emotion === 'sleepy' ? { rx: 16, ry: 20 } : { rx: 18, ry: curious ? 34 : 30 }

  return (
    <g transform={`translate(${gx} ${gy})`} style={{ color }}>
      <ellipse rx={86} ry={100} fill={color} opacity={0.05 + vibe * 0.28} />
      {emotion === 'angry' ? (
        <path
          d={side === 'left' ? 'M-70,-96 L62,-116' : 'M-62,-116 L70,-96'}
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
        />
      ) : null}
      {curious ? (
        <path
          d={side === 'left' ? 'M-58,-102 Q0,-118 58,-98' : 'M-58,-118 Q0,-142 62,-112'}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
      ) : null}
      <g transform={`scale(${pulse} ${Math.max(0.045, squash * pulse)})`} filter="url(#eyeGlow)">
        {emotion === 'happy' ? (
          <path d="M-82,26 Q0,-72 82,26" fill="none" stroke="currentColor" strokeWidth="36" strokeLinecap="round" />
        ) : null}
        {emotion === 'sad' ? (
          <path d="M-82,-18 Q0,74 82,-18" fill="none" stroke="currentColor" strokeWidth="34" strokeLinecap="round" />
        ) : null}
        {emotion === 'love' ? <path d={HEART} fill="currentColor" /> : null}
        {emotion === 'excited' ? <circle r="70" fill="currentColor" /> : null}
        {emotion === 'angry' ? (
          <path
            d="M-78,-16 L76,-58 L76,48 L-78,28 Z"
            fill="currentColor"
            transform={side === 'right' ? 'scale(-1,1)' : undefined}
          />
        ) : null}
        {emotion === 'idle' || emotion === 'sleepy' ? (
          <rect x="-52" y="-80" width="104" height="160" rx="52" fill="currentColor" />
        ) : null}
        {curious ? <rect x="-46" y="-90" width="92" height="176" rx="46" fill="currentColor" /> : null}
        {filled && emotion !== 'love' ? (
          <ellipse cx={px} cy={py} rx={pupil.rx} ry={pupil.ry} fill="#070807" />
        ) : null}
        {filled ? (
          <ellipse cx={-16 - gazeX * 4} cy={-36} rx="12" ry="7" fill="#f4ffd4" opacity={emotion === 'love' ? 0.85 : 0.55} />
        ) : null}
        {emotion === 'excited' ? (
          <g fill="#fff">
            <circle cx="-36" cy="-42" r="4.5" opacity={0.35 + 0.65 * Math.abs(Math.sin(phase * 7))} />
            <circle cx="30" cy="-18" r="2.6" opacity={0.25 + 0.55 * Math.abs(Math.sin(phase * 5 + 1))} />
          </g>
        ) : null}
      </g>
    </g>
  )
}

export function EyesScreen({
  emotion,
  gazeX,
  gazeY,
  blink,
  vibe,
  phase,
}: {
  emotion: Emotion
  gazeX: number
  gazeY: number
  blink: number
  vibe: number
  phase: number
}) {
  const shared = { emotion, gazeX, gazeY, blink, vibe, phase }
  return (
    <svg className="eyes-svg" viewBox="0 0 800 480" role="img" aria-label={`${emotion} eyes`}>
      <defs>
        <radialGradient id="lcdFill" cx="50%" cy="42%" r="75%">
          <stop offset="0%" stopColor="#14180f" />
          <stop offset="70%" stopColor="#070807" />
          <stop offset="100%" stopColor="#030403" />
        </radialGradient>
        <filter id="eyeGlow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width="800" height="480" fill="url(#lcdFill)" />
      <g transform="translate(268 250) scale(1.22)">
        <EyeGlyph side="left" {...shared} />
      </g>
      <g transform="translate(532 250) scale(1.22)">
        <EyeGlyph side="right" {...shared} />
      </g>
    </svg>
  )
}
