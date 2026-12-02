import { describe, expect, it } from 'vitest'
import { parseCommand, parseDuration } from './parseCommand.ts'

function intent(phrase: string, wake = false) {
  const parsed = parseCommand(phrase, wake)
  expect(parsed.ok, phrase).toBe(true)
  if (!parsed.ok) throw new Error(phrase)
  return parsed.intent
}

describe('parseCommand', () => {
  it('requires a wake word on the microphone path', () => {
    expect(parseCommand('come here', true)).toMatchObject({ ok: false, reason: 'no-wake' })
    expect(intent('Makad come here', true)).toEqual({ type: 'come_here' })
    expect(intent('hey m4 be happy', true)).toEqual({ type: 'emotion', emotion: 'happy' })
    expect(intent('M4K4, what time is it', true)).toEqual({ type: 'time' })
    expect(intent('em four dance', true)).toEqual({ type: 'dance' })
    expect(intent('makad', true)).toEqual({ type: 'listen' })
  })

  it('accepts typed commands without a wake word', () => {
    expect(intent('come here')).toEqual({ type: 'come_here' })
    expect(intent('follow me')).toEqual({ type: 'follow' })
    expect(intent('dance')).toEqual({ type: 'dance' })
    expect(intent('stop')).toEqual({ type: 'stop' })
    expect(intent('be sleepy')).toEqual({ type: 'emotion', emotion: 'sleepy' })
    expect(intent('what time is it?')).toEqual({ type: 'time' })
    expect(intent('look left')).toEqual({ type: 'look', yaw: -45 })
    expect(intent('tilt right')).toEqual({ type: 'look', roll: 20 })
  })

  it('parses timers and alarms', () => {
    expect(intent('set a timer for 1 minute')).toEqual({ type: 'timer', seconds: 60 })
    expect(intent('makad set a timer for 90 seconds', true)).toEqual({ type: 'timer', seconds: 90 })
    expect(intent('set a timer for one minute and 30 seconds')).toEqual({ type: 'timer', seconds: 90 })
    expect(intent('set a timer for half a minute')).toEqual({ type: 'timer', seconds: 30 })
    expect(intent('timer')).toEqual({ type: 'need_timer' })
    expect(intent('set an alarm for 7:30')).toEqual({ type: 'alarm', time: '07:30' })
    expect(intent('alarm at 7:30 pm')).toEqual({ type: 'alarm', time: '19:30' })
    expect(intent('wake me at 8 am')).toEqual({ type: 'alarm', time: '08:00' })
  })

  it('keeps drive pulses and unknown phrases distinct', () => {
    expect(intent('go forward')).toMatchObject({ type: 'pulse', linear: 0.4 })
    expect(intent('turn left')).toMatchObject({ type: 'pulse', angular: 1.4 })
    expect(intent('please do a backflip')).toEqual({ type: 'unknown' })
    expect(parseDuration('1 minute and 15 seconds')).toBe(75)
  })
})
