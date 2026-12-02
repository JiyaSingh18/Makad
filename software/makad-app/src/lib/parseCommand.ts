import type { Emotion } from '../types'
import { clamp } from './format'

export type Intent =
  | { type: 'listen' }
  | { type: 'unknown' }
  | { type: 'need_timer' }
  | { type: 'need_alarm' }
  | { type: 'identity' }
  | { type: 'come_here' }
  | { type: 'follow' }
  | { type: 'patrol' }
  | { type: 'stop' }
  | { type: 'dance' }
  | { type: 'time' }
  | { type: 'status' }
  | { type: 'vibe'; on: boolean }
  | { type: 'emotion'; emotion: Emotion }
  | { type: 'timer'; seconds: number }
  | { type: 'alarm'; time: string }
  | { type: 'look'; yaw?: number; pitch?: number; roll?: number }
  | { type: 'pulse'; linear: number; angular: number; seconds: number }

export type ParseResult =
  | { ok: true; woke: boolean; intent: Intent }
  | { ok: false; woke: boolean; reason: 'no-wake' | 'empty' }

const WAKE =
  /^(?:hey\s+|ok\s+|okay\s+)?(?:makad|mackad|macad|makkad|makaad|m\s*4\s*k\s*4|m4k4|em\s*four\s*kay\s*four|em\s*four|mark\s*ad|m4|em\s*4)\b[\s,]*/

const NUMBERS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  ninety: 90,
}

const EMOTION_WORDS: Record<string, Emotion> = {
  happy: 'happy',
  cheerful: 'happy',
  glad: 'happy',
  curious: 'curious',
  sleepy: 'sleepy',
  tired: 'sleepy',
  sleep: 'sleepy',
  excited: 'excited',
  sad: 'sad',
  unhappy: 'sad',
  angry: 'angry',
  mad: 'angry',
  love: 'love',
  loving: 'love',
  idle: 'idle',
  neutral: 'idle',
  calm: 'idle',
}

export function normalizeCommand(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/(\d)\s*:\s*(\d)/g, '$1:$2')
    .replace(/[^a-z0-9:\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export function parseDuration(text: string): number | null {
  const source = text.replace(/half an? minutes?/g, '30 seconds')
  const re =
    /(\d+(?:\.\d+)?|a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|ninety)\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?)/g
  let total = 0
  let found = false
  for (const match of source.matchAll(re)) {
    found = true
    const n = NUMBERS[match[1]] ?? Number(match[1])
    const unit = match[2]
    if (unit.startsWith('h')) total += n * 3600
    else if (unit.startsWith('m')) total += n * 60
    else total += n
  }
  if (!found) {
    const short = /(\d+)\s*(h|m|s)\b/g
    for (const match of source.matchAll(short)) {
      found = true
      const n = Number(match[1])
      if (match[2] === 'h') total += n * 3600
      else if (match[2] === 'm') total += n * 60
      else total += n
    }
  }
  if (!found) return null
  const seconds = Math.round(total)
  if (seconds < 1 || seconds > 86_400) return null
  return seconds
}

function parseTimer(rest: string): Intent | null {
  if (!/\btimer\b/.test(rest)) return null
  const after = rest.replace(/^.*?\btimer\b(?:\s+for)?\s*/, '').trim()
  if (!after) return { type: 'need_timer' }
  const seconds = parseDuration(after)
  if (seconds === null) return { type: 'need_timer' }
  return { type: 'timer', seconds }
}

function parseAlarm(rest: string): Intent | null {
  if (!/\b(alarm|wake me)\b/.test(rest)) return null
  const match = rest.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/)
  if (!match) return { type: 'need_alarm' }
  let hour = Number(match[1])
  const minute = match[2] ? Number(match[2]) : 0
  const ap = match[3]
  if (ap === 'pm' && hour < 12) hour += 12
  if (ap === 'am' && hour === 12) hour = 0
  if (hour > 23 || minute > 59) return { type: 'need_alarm' }
  return { type: 'alarm', time: `${pad(hour)}:${pad(minute)}` }
}

function parseLook(rest: string): Intent | null {
  if (
    /\b(center|centre)\b.*\bhead\b|\bhead\b.*\b(center|centre)\b|\blook (?:straight )?ahead\b|\blook at me\b|\bface me\b/.test(
      rest,
    )
  ) {
    return { type: 'look', yaw: 0, pitch: 0, roll: 0 }
  }
  if (!/\b(look|tilt|lean)\b/.test(rest)) return null
  const intent: Extract<Intent, { type: 'look' }> = { type: 'look' }
  const roll = /\b(tilt|lean|roll)\b/.test(rest)
  if (/\bleft\b/.test(rest)) {
    if (roll) intent.roll = -20
    else intent.yaw = -45
  }
  if (/\bright\b/.test(rest)) {
    if (roll) intent.roll = 20
    else intent.yaw = 45
  }
  if (/\bup\b/.test(rest)) intent.pitch = 24
  if (/\bdown\b/.test(rest)) intent.pitch = -20
  if (intent.yaw === undefined && intent.pitch === undefined && intent.roll === undefined) return null
  return intent
}

function parseEmotion(rest: string): Intent | null {
  const match =
    rest.match(
      /\b(happy|cheerful|glad|curious|sleepy|tired|sleep|excited|sad|unhappy|angry|mad|love|loving|idle|neutral|calm)\b/,
    )
  if (!match || rest.length > 48) return null
  return { type: 'emotion', emotion: EMOTION_WORDS[match[1]] }
}

function parseRest(rest: string): Intent {
  if (/\b(stop|kill|end)\b.*\b(music|vibe|beat)\b|\b(quiet|silence)\b|\bmute music\b/.test(rest)) {
    return { type: 'vibe', on: false }
  }
  if (/\b(stop|halt|freeze|cancel|enough|stay)\b/.test(rest)) return { type: 'stop' }
  if (/\bcome(?:\s+(?:here|over|to me))?\b/.test(rest)) return { type: 'come_here' }
  if (/\bfollow(?:\s+me)?\b/.test(rest)) return { type: 'follow' }
  if (/\b(patrol|wander)\b/.test(rest)) return { type: 'patrol' }
  if (/\b(dance|spin|twirl)\b/.test(rest)) return { type: 'dance' }
  const timer = parseTimer(rest)
  if (timer) return timer
  const alarm = parseAlarm(rest)
  if (alarm) return alarm
  if (/whats?\s+(?:is\s+)?(?:the\s+)?time|what time|tell me the time|current time|^time$/.test(rest)) {
    return { type: 'time' }
  }
  if (/\b(vibe|music|beat)\b|\bplay\b.*\b(song|music|something)\b/.test(rest)) return { type: 'vibe', on: true }
  if (/\bwho are you\b|\byour name\b|\bwhat are you\b/.test(rest)) return { type: 'identity' }
  if (/\b(status|battery|charge|power)\b|\bhow are you\b/.test(rest)) return { type: 'status' }
  const look = parseLook(rest)
  if (look) return look
  if (/\bturn left\b|\brotate left\b/.test(rest)) return { type: 'pulse', linear: 0, angular: 1.4, seconds: 0.7 }
  if (/\bturn right\b|\brotate right\b/.test(rest)) return { type: 'pulse', linear: 0, angular: -1.4, seconds: 0.7 }
  if (/\b(go|drive|move) forward\b/.test(rest)) return { type: 'pulse', linear: 0.4, angular: 0, seconds: 1 }
  if (/\b(go|drive) back\b|\bback up\b/.test(rest)) return { type: 'pulse', linear: -0.3, angular: 0, seconds: 0.8 }
  const emotion = parseEmotion(rest)
  if (emotion) return emotion
  return { type: 'unknown' }
}

export function parseCommand(raw: string, requireWake: boolean): ParseResult {
  const text = normalizeCommand(raw)
  if (!text) return { ok: false, woke: false, reason: 'empty' }
  const wokeMatch = WAKE.exec(text)
  const woke = Boolean(wokeMatch)
  const rest = wokeMatch ? text.slice(wokeMatch[0].length).trim() : text
  if (requireWake && !woke) return { ok: false, woke: false, reason: 'no-wake' }
  if (!rest) {
    if (woke) return { ok: true, woke, intent: { type: 'listen' } }
    return { ok: false, woke, reason: 'empty' }
  }
  const intent = parseRest(rest)
  if (intent.type === 'look') {
    if (intent.yaw !== undefined) intent.yaw = clamp(intent.yaw, -110, 110)
    if (intent.pitch !== undefined) intent.pitch = clamp(intent.pitch, -30, 40)
    if (intent.roll !== undefined) intent.roll = clamp(intent.roll, -35, 35)
  }
  return { ok: true, woke, intent }
}
