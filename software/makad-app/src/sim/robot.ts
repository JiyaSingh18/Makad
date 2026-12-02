import { audio, BEEP_GLYPH, type BeepId } from '../lib/audio'
import { clamp, formatDuration, formatMinute, round } from '../lib/format'
import { integrate, limitDrive, ROOM, seekPerson, V_MAX, wrapAngle } from '../lib/kinematics'
import { parseCommand, type Intent } from '../lib/parseCommand'
import { batteryModel, PACK_WH } from '../lib/power'
import { buildCommand, parseInbound, type TelemetryPatch } from '../lib/protocol'
import {
  DEFAULT_WS,
  type ConnMode,
  type DriveMode,
  type Emotion,
  type FaceStatus,
  type HistorySample,
  type LedMode,
  type LinkId,
  type LinkState,
  type RobotSnapshot,
  type VibeSource,
  type WsStatus,
} from '../types'

const EMOTION_LINE: Record<Emotion, string> = {
  idle: "I'm here.",
  happy: 'Heh.',
  curious: 'Hmm?',
  sleepy: 'Mmm. Dim the lights.',
  excited: 'Okay okay okay.',
  sad: 'Oh.',
  angry: 'Hey.',
  love: 'Aww.',
}

const EMOTION_BEEP: Record<Emotion, BeepId> = {
  idle: 'ack',
  happy: 'happy',
  curious: 'curious',
  sleepy: 'sleepy',
  excited: 'excited',
  sad: 'sad',
  angry: 'angry',
  love: 'love',
}

const WAYPOINTS = [
  { x: 1.05, y: 0.75 },
  { x: 1.05, y: -0.7 },
  { x: -1.05, y: -0.7 },
  { x: -1.05, y: 0.75 },
]

function emotionPose(emotion: Emotion): { yaw: number; pitch: number; roll: number } {
  switch (emotion) {
    case 'sleepy':
      return { yaw: 0, pitch: -22, roll: 0 }
    case 'sad':
      return { yaw: 0, pitch: -12, roll: -6 }
    case 'excited':
      return { yaw: 0, pitch: 10, roll: 0 }
    case 'happy':
      return { yaw: 0, pitch: 6, roll: 0 }
    case 'angry':
      return { yaw: 0, pitch: 4, roll: -8 }
    case 'love':
      return { yaw: 8, pitch: 8, roll: 8 }
    case 'curious':
      return { yaw: -14, pitch: 12, roll: 6 }
    default:
      return { yaw: 0, pitch: 2, roll: 0 }
  }
}

function approach(current: number, target: number, maxDelta: number): number {
  const delta = target - current
  if (Math.abs(delta) <= maxDelta) return target
  return current + Math.sign(delta) * maxDelta
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

function frame(cb: () => void): number {
  if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(cb)
  return setTimeout(cb, 32) as unknown as number
}

const BOOT_PACK = batteryModel(PACK_WH * 0.82, 0.36)

function blank(): RobotSnapshot {
  return {
    wall: 0,
    emotion: 'sleepy',
    gazeX: 0,
    gazeY: 0.2,
    blink: 1,
    vibe: 0,
    vibeOn: false,
    vibeSource: 'off',
    yaw: 0,
    pitch: -22,
    roll: 0,
    yawTarget: 0,
    pitchTarget: -22,
    rollTarget: 0,
    tempYaw: 30.4,
    tempPitch: 30.1,
    tempRoll: 29.8,
    tempC0: 46.2,
    x: 0,
    y: -0.45,
    theta: 0,
    linear: 0,
    angular: 0,
    vl: 0,
    vr: 0,
    mode: 'manual',
    inputX: 0,
    inputY: 0,
    personX: 0,
    personY: 1,
    distance: 1.45,
    arrived: false,
    lost: false,
    trail: [{ x: 0, y: -0.45 }],
    voltage: BOOT_PACK.voltage,
    current: BOOT_PACK.current,
    power: BOOT_PACK.power,
    soc: BOOT_PACK.soc,
    wh: BOOT_PACK.wh,
    links: { C0: 'ok', D1: 'ok', C2: 'ok', C3: 'ok' },
    rtt: { C0: 0.4, D1: 2.2, C2: 3.1, C3: 3.4 },
    led: 'idle',
    ledTick: 1,
    conn: 'simulator',
    wsStatus: 'idle',
    wsUrl: DEFAULT_WS,
    wsError: '',
    events: [],
    history: [],
    speedCap: 0.5,
    heard: '',
    interim: '',
    reply: '',
    beepLine: '',
    aside: '',
    listening: false,
    muted: false,
    timerEndsAt: null,
    timerSeconds: 60,
    timerFlashUntil: 0,
    alarmAt: null,
    alarmRinging: false,
    face: 'off',
    booting: 1,
    headManual: false,
  }
}

class Robot {
  private listeners = new Set<() => void>()
  private snapshot: RobotSnapshot = blank()
  private readonly serverSnapshot: RobotSnapshot = blank()
  private running = false
  private frameId = 0
  private bootedOnce = false

  private wall = 0
  private emotion: Emotion = 'sleepy'
  private userEmotion = false
  private gX = 0
  private gY = 0.2
  private gazeTX = 0
  private gazeTY = 0.2
  private nextSaccade = 0
  private pointerUntil = 0
  private pointerGX = 0
  private pointerGY = 0
  private faceUntil = 0
  private faceGX = 0
  private faceGY = 0
  private blinking = false
  private blinkStart = 0
  private nextBlink = 0
  private blink = 1
  private vibeSm = 0
  private vibeOn = false
  private vibeSource: VibeSource = 'off'
  private yawT = 0
  private pitchT = -22
  private rollT = 0
  private yaw = 0
  private pitch = -22
  private roll = 0
  private headManual = false
  private prevYaw = 0
  private prevPitch = -22
  private prevRoll = 0
  private tempYaw = 30.4
  private tempPitch = 30.1
  private tempRoll = 29.8
  private tempC0 = 46.2
  private x = 0
  private y = -0.45
  private theta = 0
  private linear = 0
  private angular = 0
  private vl = 0
  private vr = 0
  private mode: DriveMode = 'manual'
  private inputX = 0
  private inputY = 0
  private stickX = 0
  private stickY = 0
  private pointerStick = false
  private pulse: { linear: number; angular: number; until: number } | null = null
  private personX = 0
  private personY = 1
  private personHeading = 0.4
  private personPause = 0
  private arrived = false
  private lost = false
  private arrivedLatch = false
  private lostLatch = false
  private blockLatch = false
  private danceLeft = 0
  private wpIndex = 0
  private trail: { x: number; y: number }[] = [{ x: 0, y: -0.45 }]
  private trailAcc = 0
  private wh = PACK_WH * 0.82
  private simCurrent = 0.36
  private links: Record<LinkId, LinkState> = { C0: 'ok', D1: 'ok', C2: 'ok', C3: 'ok' }
  private rtt: Record<LinkId, number | null> = { C0: 0.4, D1: 2.2, C2: 3.1, C3: 3.4 }
  private ledTick = 1
  private conn: ConnMode = 'simulator'
  private wsStatus: WsStatus = 'idle'
  private wsUrl = DEFAULT_WS
  private wsError = ''
  private events: RobotSnapshot['events'][number][] = []
  private history: HistorySample[] = []
  private histAcc = 0
  private eventId = 0
  private heard = ''
  private interim = ''
  private reply = ''
  private beepLine = ''
  private aside = ''
  private listening = false
  private muted = false
  private timerEndsAt: number | null = null
  private timerSeconds = 60
  private timerFlashUntil = 0
  private alarmAt: string | null = null
  private alarmRinging = false
  private lastMinute = ''
  private face: FaceStatus = 'off'
  private boot = 1
  private ackUntil = 0
  private bootNoted = false
  private poseHold = 0
  private batteryHold = 0
  private servoHold = 0
  private linkHold = 0
  private remoteBattery: { voltage: number; current: number; soc: number } | null = null
  private remoteLinks: Record<LinkId, LinkState> | null = null
  private ws: WebSocket | null = null
  private cmdSeq = 0
  private sendAcc = 0
  private pingAcc = 0
  private lastPingId = ''
  private lastPingAt = 0
  private pingRtt: number | null = null
  private rttAcc = 0
  private speedCap = 0.5
  private last = 0

  get = (): RobotSnapshot => this.snapshot

  getServerSnapshot = (): RobotSnapshot => this.serverSnapshot

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  start(): void {
    if (this.running) return
    this.running = true
    const now = nowMs()
    if (!this.bootedOnce) {
      this.bootedOnce = true
      this.nextBlink = now + 900
      this.nextSaccade = now + 700
      this.lastMinute = formatMinute(Date.now())
      this.log('info', 'Simulator online. This console is standing in for C0.')
      this.log('info', 'D1 face, C2 head and C3 base answered on the virtual RS-422 link.')
      this.log('info', 'Waking up. Head was down.')
      audio.play('online')
    }
    this.last = now
    this.queue()
  }

  submit(raw: string): void {
    const text = raw.trim()
    if (!text) return
    this.heard = text
    this.interim = ''
    this.aside = ''
    const parsed = parseCommand(text, false)
    if (!parsed.ok) return
    this.log('cmd', `Typed “${text}”`)
    this.run(parsed.intent)
    this.emit()
  }

  hear(raw: string): void {
    const text = raw.trim()
    if (!text) return
    this.heard = text
    this.interim = ''
    const parsed = parseCommand(text, true)
    if (!parsed.ok) {
      this.aside = 'No wake word, so I stayed quiet.'
      this.emit()
      return
    }
    this.aside = ''
    this.log('cmd', `Heard “${text}”`)
    this.run(parsed.intent)
    this.emit()
  }

  setInterim(text: string): void {
    if (text === this.interim) return
    this.interim = text
    this.emit()
  }

  setListening(on: boolean): void {
    this.listening = on
    if (on) {
      this.reply = 'Listening for M4, M4K4, or Makad.'
      this.beepLine = BEEP_GLYPH.listen
      this.ackUntil = nowMs() + 700
    }
    this.emit()
  }

  setEmotion(emotion: Emotion): void {
    this.headManual = false
    this.applyEmotion(emotion, true)
    this.say(EMOTION_LINE[emotion], EMOTION_BEEP[emotion])
    this.log('cmd', `Emotion · ${emotion}`)
    this.emit()
  }

  setHead(partial: { yaw?: number; pitch?: number; roll?: number }): void {
    this.headManual = true
    if (partial.yaw !== undefined) this.yawT = clamp(partial.yaw, -110, 110)
    if (partial.pitch !== undefined) this.pitchT = clamp(partial.pitch, -30, 40)
    if (partial.roll !== undefined) this.rollT = clamp(partial.roll, -35, 35)
    this.send('head', { yaw: round(this.yawT, 1), pitch: round(this.pitchT, 1), roll: round(this.rollT, 1) })
    this.emit()
  }

  centerHead(): void {
    this.headManual = true
    this.yawT = 0
    this.pitchT = 0
    this.rollT = 0
    this.say('Head centered.', 'ack')
    this.log('cmd', 'Head centered')
    this.send('head', { yaw: 0, pitch: 0, roll: 0 })
    this.emit()
  }

  comeHere(): void {
    this.run({ type: 'come_here' })
    this.emit()
  }

  follow(): void {
    this.run({ type: 'follow' })
    this.emit()
  }

  dance(): void {
    this.run({ type: 'dance' })
    this.emit()
  }

  patrol(): void {
    this.run({ type: 'patrol' })
    this.emit()
  }

  stop(): void {
    this.run({ type: 'stop' })
    this.emit()
  }

  burst(linear: number, angular: number, seconds: number): void {
    this.run({ type: 'pulse', linear, angular, seconds })
    this.emit()
  }

  beep(id: BeepId): void {
    this.beepLine = BEEP_GLYPH[id]
    this.ackUntil = nowMs() + 600
    this.ledTick += 1
    audio.play(id)
    this.log('beep', BEEP_GLYPH[id])
    this.emit()
  }

  setSpeedCap(value: number): void {
    this.speedCap = clamp(value, 0.15, V_MAX)
    this.emit()
  }

  setStick(x: number, y: number, active: boolean): void {
    this.pointerStick = active
    this.stickX = active ? clamp(x, -1, 1) : 0
    this.stickY = active ? clamp(y, -1, 1) : 0
    if (active && Math.hypot(this.stickX, this.stickY) > 0.18 && this.mode !== 'manual') {
      this.enterMode('manual')
      this.log('info', 'Manual drive. Autopilot cancelled.')
    }
    this.inputX = this.stickX
    this.inputY = this.stickY
    this.emit()
  }

  setPerson(x: number, y: number): void {
    this.personX = clamp(x, ROOM.minX + 0.05, ROOM.maxX - 0.05)
    this.personY = clamp(y, ROOM.minY + 0.05, ROOM.maxY - 0.05)
    this.personPause = nowMs() + 1500
    this.emit()
  }

  setFaceGaze(x: number, y: number): void {
    this.faceGX = clamp(x, -1, 1)
    this.faceGY = clamp(y, -1, 1)
    this.faceUntil = nowMs() + 500
  }

  setFace(face: FaceStatus): void {
    this.face = face
    if (face !== 'on') this.faceUntil = 0
    this.emit()
  }

  armTimer(seconds: number): void {
    this.run({ type: 'timer', seconds })
    this.emit()
  }

  cancelTimer(): void {
    this.timerEndsAt = null
    this.timerFlashUntil = 0
    this.say('Timer cancelled.', 'ack')
    this.log('cmd', 'Timer cancelled')
    this.emit()
  }

  setAlarm(time: string | null): void {
    if (time) this.run({ type: 'alarm', time })
    else {
      this.alarmAt = null
      this.alarmRinging = false
      this.say('Alarm cleared.', 'ack')
      this.log('cmd', 'Alarm cleared')
    }
    this.emit()
  }

  dismissAlert(): void {
    this.alarmRinging = false
    this.timerFlashUntil = 0
    this.emit()
  }

  async startVibe(source: 'beat' | 'mic'): Promise<void> {
    if (source === 'mic') {
      const ok = await audio.startMic()
      if (!ok) {
        audio.startBeat()
        this.vibeOn = true
        this.vibeSource = 'beat'
        this.say('No microphone. Using my own beat.', 'vibe')
        this.log('warn', 'Microphone unavailable. Onboard beat instead.')
        this.send('vibe', { on: true })
        this.emit()
        return
      }
      this.vibeOn = true
      this.vibeSource = 'mic'
      this.say('I can hear the room.', 'vibe')
    } else {
      audio.startBeat()
      this.vibeOn = true
      this.vibeSource = 'beat'
      this.say('Dropping a beat.', 'vibe')
    }
    this.log('cmd', `Vibe · ${this.vibeSource}`)
    this.send('vibe', { on: true })
    this.emit()
  }

  stopVibe(): void {
    audio.stopVibe()
    this.vibeOn = false
    this.vibeSource = 'off'
    this.vibeSm = 0
    this.say('Music off.', 'stop')
    this.send('vibe', { on: false })
    this.emit()
  }

  toggleMute(): void {
    this.muted = !this.muted
    audio.setMuted(this.muted)
    if (!this.muted) {
      audio.unlock()
      audio.play('online')
    }
    this.emit()
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    audio.setMuted(muted)
    this.emit()
  }

  setWsUrl(url: string): void {
    this.wsUrl = url
    this.emit()
  }

  connect(url: string): void {
    const trimmed = url.trim()
    this.wsUrl = trimmed
    if (!/^wss?:\/\/.+/i.test(trimmed)) {
      this.conn = 'websocket'
      this.wsStatus = 'error'
      this.wsError = 'Use a ws:// or wss:// address.'
      this.emit()
      return
    }
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem('makad.ws', trimmed)
    } catch {
      /* storage may be blocked */
    }
    const previous = this.ws
    this.ws = null
    if (previous && previous.readyState < 2) previous.close()
    this.conn = 'websocket'
    this.wsStatus = 'connecting'
    this.wsError = ''
    this.poseHold = 0
    this.emit()
    let socket: WebSocket
    try {
      socket = new WebSocket(trimmed)
    } catch {
      this.failLink('That address could not be opened.')
      return
    }
    this.ws = socket
    socket.onopen = () => {
      if (this.ws !== socket) return
      this.wsStatus = 'connected'
      this.wsError = ''
      this.log('info', `Linked to C0 at ${trimmed}.`)
      this.emit()
    }
    socket.onerror = () => {
      if (this.ws !== socket) return
      this.failLink('Socket error. The preview is still simulating.')
    }
    socket.onclose = () => {
      if (this.ws !== socket) return
      this.ws = null
      this.failLink('Connection closed. The preview is still simulating.')
    }
    socket.onmessage = (ev) => {
      if (this.ws !== socket || typeof ev.data !== 'string') return
      try {
        const patch = parseInbound(JSON.parse(ev.data))
        if (patch) this.applyPatch(patch)
      } catch {
        /* malformed frames are ignored */
      }
    }
  }

  disconnect(): void {
    const socket = this.ws
    this.ws = null
    this.poseHold = 0
    this.batteryHold = 0
    this.servoHold = 0
    this.linkHold = 0
    this.conn = 'simulator'
    this.wsStatus = 'idle'
    this.wsError = ''
    this.links = { C0: 'ok', D1: 'ok', C2: 'ok', C3: 'ok' }
    if (socket && socket.readyState < 2) socket.close()
    this.log('info', 'Simulator mode.')
    this.emit()
  }

  private run(intent: Intent): void {
    switch (intent.type) {
      case 'listen':
        this.applyEmotion('curious', false)
        this.say("I'm listening.", 'listen')
        return
      case 'unknown':
        this.applyEmotion('curious', false)
        this.say("I don't know that one.", 'unknown')
        return
      case 'need_timer':
        this.say('How long? Try one minute.', 'curious')
        return
      case 'need_alarm':
        this.say('What time? Say 7:30.', 'curious')
        return
      case 'identity':
        this.applyEmotion('happy', false)
        this.say('M4K4-D. Friends call me Makad.', 'identity')
        return
      case 'come_here':
        this.enterMode('come_here')
        this.applyEmotion('curious', false)
        this.say("On my way. I'll stop between 0.6 and 0.9 metres.", 'come')
        this.log('cmd', 'Come here')
        this.send('mode', { mode: 'come_here' })
        return
      case 'follow':
        this.enterMode('follow')
        this.applyEmotion('curious', false)
        this.say('Following. I stay under 0.5 m/s and stop if you pass 3 metres.', 'follow')
        this.log('cmd', 'Follow me')
        this.send('mode', { mode: 'follow' })
        return
      case 'patrol':
        this.enterMode('patrol')
        this.wpIndex = 0
        this.applyEmotion('curious', false)
        this.say('Patrolling the room.', 'patrol')
        this.log('cmd', 'Patrol')
        this.send('mode', { mode: 'patrol' })
        return
      case 'stop':
        this.enterMode('manual')
        this.pulse = null
        this.pointerStick = false
        this.stickX = 0
        this.stickY = 0
        this.linear = 0
        this.angular = 0
        this.say('Holding.', 'stop')
        this.log('cmd', 'Stop')
        this.send('drive', { linear: 0, angular: 0 })
        this.send('mode', { mode: 'manual' })
        return
      case 'dance':
        this.enterMode('dance')
        this.danceLeft = 3.6
        this.applyEmotion('excited', false)
        this.say('One excited spin.', 'dance')
        this.log('cmd', 'Dance')
        this.send('mode', { mode: 'dance' })
        return
      case 'time': {
        const nice = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
        this.say(`It's ${nice}.`, 'time')
        return
      }
      case 'status': {
        const pack = this.displayedPack()
        const soc = Math.round(pack.soc * 100)
        const down = (Object.keys(this.linkMap()) as LinkId[]).filter((id) => this.linkMap()[id] !== 'ok')
        const links = down.length === 0 ? 'C0, D1, C2 and C3 are up.' : `${down.join(' and ')} need a look.`
        this.say(`Pack is ${pack.voltage.toFixed(2)} volts, ${soc} percent. ${links}`, 'status')
        return
      }
      case 'vibe':
        if (intent.on) void this.startVibe('beat')
        else this.stopVibe()
        return
      case 'emotion':
        this.headManual = false
        this.applyEmotion(intent.emotion, true)
        this.say(EMOTION_LINE[intent.emotion], EMOTION_BEEP[intent.emotion])
        this.log('cmd', `Emotion · ${intent.emotion}`)
        return
      case 'timer':
        this.timerEndsAt = Date.now() + intent.seconds * 1000
        this.timerSeconds = intent.seconds
        this.timerFlashUntil = 0
        this.say(`Timer set for ${formatDuration(intent.seconds)}.`, 'timer')
        this.log('cmd', `Timer · ${formatDuration(intent.seconds)}`)
        this.send('timer', { seconds: intent.seconds })
        return
      case 'alarm':
        this.alarmAt = intent.time
        this.alarmRinging = false
        this.say(`Alarm set for ${intent.time}. It rings when that minute begins.`, 'timer')
        this.log('cmd', `Alarm · ${intent.time}`)
        this.send('alarm', { time: intent.time })
        return
      case 'look':
        this.headManual = true
        if (intent.yaw !== undefined) this.yawT = intent.yaw
        if (intent.pitch !== undefined) this.pitchT = intent.pitch
        if (intent.roll !== undefined) this.rollT = intent.roll
        this.say('Looking.', 'ack')
        this.send('head', { yaw: round(this.yawT, 1), pitch: round(this.pitchT, 1), roll: round(this.rollT, 1) })
        return
      case 'pulse':
        this.enterMode('manual')
        this.pulse = {
          linear: intent.linear,
          angular: intent.angular,
          until: nowMs() + intent.seconds * 1000,
        }
        this.say('Moving.', 'ack')
        return
      default: {
        const never: never = intent
        return never
      }
    }
  }

  private enterMode(mode: DriveMode): void {
    this.mode = mode
    if (mode !== 'dance') this.danceLeft = 0
    this.arrived = false
    this.lost = false
    this.arrivedLatch = false
    this.lostLatch = false
    this.blockLatch = false
  }

  private applyEmotion(emotion: Emotion, fromUser: boolean): void {
    this.emotion = emotion
    if (fromUser) this.userEmotion = true
    if (!this.headManual) {
      const pose = emotionPose(emotion)
      this.yawT = pose.yaw
      this.pitchT = pose.pitch
      this.rollT = pose.roll
    }
    this.send('emotion', { emotion })
  }

  private say(reply: string, beep: BeepId): void {
    this.reply = reply
    this.beepLine = BEEP_GLYPH[beep]
    this.ackUntil = nowMs() + 800
    this.ledTick += 1
    audio.play(beep)
    this.log('beep', `M4 · ${reply}`)
  }

  private log(level: RobotSnapshot['events'][number]['level'], text: string): void {
    this.events = [{ id: ++this.eventId, t: Date.now(), level, text }, ...this.events].slice(0, 80)
  }

  private send(cmd: string, args: Record<string, string | number | boolean>): void {
    const socket = this.ws
    if (!socket || socket.readyState !== WebSocket.OPEN) return
    const id = `c-${++this.cmdSeq}`
    try {
      socket.send(JSON.stringify(buildCommand(id, Date.now(), cmd, args)))
    } catch {
      this.failLink('Could not send to C0.')
    }
  }

  private failLink(message: string): void {
    this.poseHold = 0
    this.batteryHold = 0
    if (this.wsStatus === 'error' && this.wsError === message) return
    this.wsStatus = 'error'
    this.wsError = message
    this.log('warn', message)
    this.emit()
  }

  private applyPatch(patch: TelemetryPatch): void {
    const now = nowMs()
    if (patch.pongId && patch.pongId === this.lastPingId && this.lastPingAt) {
      this.pingRtt = round(now - this.lastPingAt, 1)
    }
    if (patch.ackOk === false) this.log('warn', `C0 rejected ${patch.ackId ?? 'a command'}.`)
    if (patch.text) this.log(patch.level === 'warn' ? 'warn' : 'info', `C0 · ${patch.text}`)
    if (patch.voltage !== undefined || patch.current !== undefined || patch.soc !== undefined) {
      const sim = batteryModel(this.wh, this.simCurrent)
      this.remoteBattery = {
        voltage: patch.voltage ?? this.remoteBattery?.voltage ?? sim.voltage,
        current: patch.current ?? this.remoteBattery?.current ?? sim.current,
        soc: patch.soc ?? this.remoteBattery?.soc ?? sim.soc,
      }
      this.batteryHold = now + 1200
    }
    if (patch.links) {
      this.remoteLinks = { ...this.links, ...patch.links }
      this.links = this.remoteLinks
      this.linkHold = now + 1200
    }
    if (patch.yaw !== undefined) {
      this.yawT = patch.yaw
      this.yaw = patch.yaw
    }
    if (patch.pitch !== undefined) {
      this.pitchT = patch.pitch
      this.pitch = patch.pitch
    }
    if (patch.roll !== undefined) {
      this.rollT = patch.roll
      this.roll = patch.roll
    }
    if (patch.tempYaw !== undefined) this.tempYaw = patch.tempYaw
    if (patch.tempPitch !== undefined) this.tempPitch = patch.tempPitch
    if (patch.tempRoll !== undefined) this.tempRoll = patch.tempRoll
    if (
      patch.tempYaw !== undefined ||
      patch.tempPitch !== undefined ||
      patch.tempRoll !== undefined ||
      patch.yaw !== undefined
    ) {
      this.servoHold = now + 1200
    }
    if (patch.x !== undefined && patch.y !== undefined && patch.theta !== undefined) {
      this.x = patch.x
      this.y = patch.y
      this.theta = patch.theta
      this.poseHold = now + 1000
    }
    if (patch.emotion) this.emotion = patch.emotion
    this.emit()
  }

  private linkMap(): Record<LinkId, LinkState> {
    if (this.conn === 'websocket' && this.wsStatus !== 'connected') {
      return { C0: 'down', D1: 'down', C2: 'down', C3: 'down' }
    }
    if (nowMs() < this.linkHold && this.remoteLinks) return this.remoteLinks
    return { C0: 'ok', D1: 'ok', C2: 'ok', C3: 'ok' }
  }

  private displayedPack() {
    const sim = batteryModel(this.wh, this.simCurrent)
    if (nowMs() < this.batteryHold && this.remoteBattery) {
      const voltage = this.remoteBattery.voltage
      const current = this.remoteBattery.current
      return {
        voltage,
        current,
        soc: this.remoteBattery.soc,
        power: round(voltage * current, 1),
        wh: round(this.remoteBattery.soc * PACK_WH, 2),
      }
    }
    return sim
  }

  private queue(): void {
    if (!this.running) return
    this.frameId = frame(() => this.step())
  }

  private step = (): void => {
    if (!this.running) return
    const now = nowMs()
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000)
    this.last = now
    this.tick(dt, now)
    this.queue()
  }

  private tick(dt: number, now: number): void {
    this.wall = Date.now()
    if (this.boot > 0) {
      this.boot = Math.max(0, this.boot - dt / 1.8)
      if (!this.userEmotion && this.boot < 0.55 && this.emotion === 'sleepy' && !this.bootNoted) {
        this.bootNoted = true
        this.applyEmotion('curious', false)
        this.log('info', 'Awake. Eyes up.')
      }
    }

    if (this.mode === 'follow' && now > this.personPause) {
      this.personHeading += dt * 0.55
      const nx = this.personX + Math.sin(this.personHeading) * 0.32 * dt
      const ny = this.personY + Math.cos(this.personHeading) * 0.32 * dt
      if (nx < ROOM.minX + 0.2 || nx > ROOM.maxX - 0.2 || ny < ROOM.minY + 0.2 || ny > ROOM.maxY - 0.2) {
        this.personHeading += Math.PI * 0.75
      } else {
        this.personX = nx
        this.personY = ny
      }
    }

    const cap = this.speedCap
    let targetL = 0
    let targetW = 0
    if (this.mode === 'manual') {
      if (this.pulse && now < this.pulse.until) {
        targetL = this.pulse.linear
        targetW = this.pulse.angular
        this.inputX = clamp(-targetW / 1.8, -1, 1)
        this.inputY = clamp(-targetL / cap, -1, 1)
      } else {
        this.pulse = null
        this.inputX = this.pointerStick ? this.stickX : 0
        this.inputY = this.pointerStick ? this.stickY : 0
        targetL = clamp(-this.inputY, -1, 1) * cap
        targetW = -this.inputX * 1.8
      }
    } else if (this.mode === 'come_here' || this.mode === 'follow') {
      this.inputX = 0
      this.inputY = 0
      const seek = seekPerson({
        mode: this.mode,
        x: this.x,
        y: this.y,
        theta: this.theta,
        personX: this.personX,
        personY: this.personY,
      })
      targetL = seek.linear
      targetW = seek.angular
      if (this.mode === 'come_here') {
        if (seek.arrived && !this.arrivedLatch) {
          this.arrivedLatch = true
          this.applyEmotion('happy', false)
          this.say("I'm here.", 'happy')
          this.log('info', 'Stopped between 0.6 and 0.9 m from you.')
        }
        if (!seek.arrived && seek.distance > 1.05) this.arrivedLatch = false
        this.arrived = this.arrivedLatch && seek.arrived
      }
      if (this.mode === 'follow') {
        if (seek.lost && !this.lostLatch) {
          this.lostLatch = true
          this.applyEmotion('sad', false)
          this.say("I lost you. I'm stopping.", 'lost')
          this.log('warn', 'Target lost past 3 m.')
        }
        if (!seek.lost && this.lostLatch) {
          this.lostLatch = false
          this.applyEmotion('curious', false)
          this.say('Found you.', 'ack')
        }
        this.lost = seek.lost
      }
    } else if (this.mode === 'patrol') {
      this.inputX = 0
      this.inputY = 0
      const wp = WAYPOINTS[this.wpIndex % WAYPOINTS.length]
      const dx = wp.x - this.x
      const dy = wp.y - this.y
      const distance = Math.hypot(dx, dy)
      if (distance < 0.22) this.wpIndex = (this.wpIndex + 1) % WAYPOINTS.length
      const err = wrapAngle(Math.atan2(-dx, dy) - this.theta)
      const turn = clamp(err * 2.2, -1.6, 1.6)
      if (Math.abs(err) > 0.7) {
        targetL = 0
        targetW = turn
      } else {
        targetL = Math.min(cap, 0.32)
        targetW = turn
      }
    } else if (this.mode === 'dance') {
      this.inputX = 0
      this.inputY = 0
      this.danceLeft -= dt
      targetW = this.danceLeft > 0.45 ? 2.4 : 0
      if (this.danceLeft <= 0) {
        this.enterMode('manual')
        this.applyEmotion('happy', false)
        this.log('info', 'Spin complete.')
        this.say('Settled.', 'happy')
      }
    }

    this.linear = approach(this.linear, targetL, 2.6 * dt)
    this.angular = approach(this.angular, targetW, 8 * dt)
    const limited = limitDrive(this.linear, this.angular, cap)
    this.linear = limited.linear
    this.angular = limited.angular
    this.vl = limited.vl
    this.vr = limited.vr

    if (now >= this.poseHold) {
      const step = integrate({ x: this.x, y: this.y, theta: this.theta }, this.linear, this.angular, dt)
      if (step.blocked && Math.abs(this.linear) > 0.05 && (this.mode === 'come_here' || this.mode === 'follow' || this.mode === 'patrol')) {
        if (!this.blockLatch) {
          this.blockLatch = true
          this.say("Path is blocked. I'm holding.", 'lost')
          this.log('warn', 'Drive stopped at the room boundary.')
        }
        this.linear = 0
        this.vl = 0
        this.vr = 0
      } else if (!step.blocked) {
        this.blockLatch = false
      }
      this.x = step.x
      this.y = step.y
      this.theta = step.theta
    }

    if ((this.mode === 'come_here' || this.mode === 'follow') && !this.headManual && !this.lost) {
      const bearing = wrapAngle(Math.atan2(-(this.personX - this.x), this.personY - this.y) - this.theta)
      this.yawT = clamp((-bearing * 180) / Math.PI, -50, 50)
      this.pitchT = 8
      this.rollT = 0
    }

    const hk = 1 - Math.exp(-dt * 6)
    this.yaw += (this.yawT - this.yaw) * hk
    this.pitch += (this.pitchT - this.pitch) * hk
    this.roll += (this.rollT - this.roll) * hk

    let tx = this.gazeTX
    let ty = this.gazeTY
    if (now < this.faceUntil) {
      tx = this.faceGX
      ty = this.faceGY
    } else if (now < this.pointerUntil) {
      tx = this.pointerGX
      ty = this.pointerGY
    } else if (now > this.nextSaccade) {
      this.gazeTX = (Math.random() - 0.5) * 1.25
      this.gazeTY = (Math.random() - 0.5) * 0.7
      this.nextSaccade = now + 1500 + Math.random() * 2600
      tx = this.gazeTX
      ty = this.gazeTY
    }
    if (this.emotion === 'sad') ty += 0.35
    if (this.emotion === 'sleepy') ty += 0.45
    if (this.emotion === 'curious' && now >= this.pointerUntil && now >= this.faceUntil) tx -= 0.15
    const steered = now < this.faceUntil || now < this.pointerUntil
    const gk = 1 - Math.exp(-dt * (steered ? 10 : 5.5))
    this.gX += (clamp(tx, -1, 1) - this.gX) * gk
    this.gY += (clamp(ty, -1, 1) - this.gY) * gk

    const sleepy = this.emotion === 'sleepy'
    if (!this.blinking && now > this.nextBlink) {
      this.blinking = true
      this.blinkStart = now
      this.nextBlink = now + (sleepy ? 800 : 2500) + Math.random() * (sleepy ? 1400 : 3600)
    }
    if (this.blinking) {
      const dur = sleepy ? 480 : 180
      const u = (now - this.blinkStart) / dur
      if (u >= 1) {
        this.blinking = false
        this.blink = 0
      } else this.blink = u < 0.4 ? u / 0.4 : 1 - (u - 0.4) / 0.6
    } else this.blink = 0
    if (sleepy) this.blink = Math.max(this.blink, 0.36)
    if (this.boot > 0) this.blink = Math.max(this.blink, this.boot)

    const drive = Math.min(1, Math.abs(this.linear) / V_MAX)
    this.simCurrent = 0.36 + drive * 1.15 + (this.mode === 'dance' ? 0.7 : 0) + (this.vibeOn ? 0.12 : 0)
    if (now >= this.batteryHold) this.wh = Math.max(0, this.wh - (7.6 * this.simCurrent * dt) / 3600)

    if (now >= this.servoHold) {
      const yawRate = Math.min(50, Math.abs(this.yaw - this.prevYaw) / Math.max(dt, 0.001))
      const pitchRate = Math.min(50, Math.abs(this.pitch - this.prevPitch) / Math.max(dt, 0.001))
      const rollRate = Math.min(50, Math.abs(this.roll - this.prevRoll) / Math.max(dt, 0.001))
      this.prevYaw = this.yaw
      this.prevPitch = this.pitch
      this.prevRoll = this.roll
      const k = 1 - Math.exp(-dt * 0.45)
      this.tempYaw += (30.4 + Math.min(12, yawRate * 0.12) - this.tempYaw) * k
      this.tempPitch += (30 + Math.min(8, pitchRate * 0.1) - this.tempPitch) * k
      this.tempRoll += (29.8 + Math.min(8, rollRate * 0.1) - this.tempRoll) * k
      this.tempC0 += (46 + (this.vibeOn ? 3.4 : 0) + drive * 4 - this.tempC0) * k
    }

    const raw = this.vibeOn ? audio.level() : 0
    this.vibeSm += (raw - this.vibeSm) * (1 - Math.exp(-dt * 14))

    const minute = formatMinute(this.wall)
    if (this.lastMinute && minute !== this.lastMinute) {
      if (this.alarmAt && this.alarmAt === minute) {
        this.alarmRinging = true
        this.timerFlashUntil = now + 8000
        this.applyEmotion('excited', true)
        this.say(`Alarm for ${this.alarmAt}.`, 'alarm')
        this.log('warn', `Alarm ${this.alarmAt}.`)
        this.ledTick += 1
      }
    }
    this.lastMinute = minute
    if (this.timerEndsAt !== null && this.wall >= this.timerEndsAt) {
      this.timerEndsAt = null
      this.timerFlashUntil = now + 8000
      this.applyEmotion('excited', true)
      this.say("Time's up.", 'alarm')
      this.log('warn', 'Timer finished.')
      this.ledTick += 1
    }

    this.trailAcc += dt
    if (this.trailAcc > 0.15) {
      this.trailAcc = 0
      this.trail = [...this.trail.slice(-48), { x: this.x, y: this.y }]
    }

    this.histAcc += dt
    if (this.histAcc > 0.45) {
      this.histAcc = 0
      const pack = this.displayedPack()
      this.history = [
        ...this.history.slice(-47),
        {
          t: this.wall,
          voltage: pack.voltage,
          current: pack.current,
          tempYaw: round(this.tempYaw, 1),
          tempPitch: round(this.tempPitch, 1),
          tempRoll: round(this.tempRoll, 1),
          vl: round(this.vl, 3),
          vr: round(this.vr, 3),
        },
      ]
    }

    this.rttAcc += dt
    if (this.rttAcc > 0.3) {
      this.rttAcc = 0
      const wob = (base: number, speed: number) => round(base + Math.abs(Math.sin((now / 1000) * speed)) * 1.3, 1)
      if (this.conn === 'websocket' && this.wsStatus !== 'connected') {
        this.rtt = { C0: null, D1: null, C2: null, C3: null }
      } else {
        this.rtt = {
          C0: this.wsStatus === 'connected' && this.pingRtt !== null ? this.pingRtt : wob(0.4, 2.2),
          D1: wob(2.1, 1.6),
          C2: wob(3.0, 1.4),
          C3: wob(3.3, 1.2),
        }
      }
    }

    this.sendAcc += dt
    if (this.sendAcc >= 0.1) {
      this.sendAcc = 0
      this.send('drive', { linear: round(this.linear, 3), angular: round(this.angular, 3) })
    }
    this.pingAcc += dt
    if (this.pingAcc >= 2 && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.pingAcc = 0
      const id = `c-${++this.cmdSeq}`
      this.lastPingId = id
      this.lastPingAt = now
      try {
        this.ws.send(JSON.stringify(buildCommand(id, Date.now(), 'ping', {})))
      } catch {
        /* the close handler reports the drop */
      }
    }

    this.emit()
  }

  private project(): RobotSnapshot {
    const now = nowMs()
    const pack = this.displayedPack()
    const t = now / 1000
    const dancing = this.mode === 'dance'
    let led: LedMode = 'idle'
    if (this.alarmRinging || now < this.timerFlashUntil) led = 'alert'
    else if (this.listening) led = 'listen'
    else if (this.lost || this.emotion === 'angry' || pack.voltage < 6.6) led = 'warn'
    else if (now < this.ackUntil) led = 'ack'
    let vibe = this.vibeSm
    if (this.alarmRinging || now < this.timerFlashUntil) vibe = Math.max(vibe, 0.4 + 0.45 * Math.abs(Math.sin(now / 140)))
    return {
      wall: this.wall,
      emotion: this.emotion,
      gazeX: this.gX,
      gazeY: this.gY,
      blink: this.blink,
      vibe,
      vibeOn: this.vibeOn,
      vibeSource: this.vibeSource,
      yaw: this.yaw + (dancing ? Math.sin(t * 6) * 16 : 0),
      pitch: this.pitch + (dancing ? 6 + Math.sin(t * 3) * 4 : 0),
      roll: this.roll + (dancing ? Math.sin(t * 4.2) * 10 : 0),
      yawTarget: this.yawT,
      pitchTarget: this.pitchT,
      rollTarget: this.rollT,
      tempYaw: round(this.tempYaw, 1),
      tempPitch: round(this.tempPitch, 1),
      tempRoll: round(this.tempRoll, 1),
      tempC0: round(this.tempC0, 1),
      x: this.x,
      y: this.y,
      theta: this.theta,
      linear: this.linear,
      angular: this.angular,
      vl: this.vl,
      vr: this.vr,
      mode: this.mode,
      inputX: this.inputX,
      inputY: this.inputY,
      personX: this.personX,
      personY: this.personY,
      distance: Math.hypot(this.personX - this.x, this.personY - this.y),
      arrived: this.arrived,
      lost: this.lost,
      trail: this.trail,
      voltage: pack.voltage,
      current: pack.current,
      power: pack.power,
      soc: pack.soc,
      wh: pack.wh,
      links: this.linkMap(),
      rtt: this.rtt,
      led,
      ledTick: this.ledTick,
      conn: this.conn,
      wsStatus: this.wsStatus,
      wsUrl: this.wsUrl,
      wsError: this.wsError,
      events: this.events,
      history: this.history,
      speedCap: this.speedCap,
      heard: this.heard,
      interim: this.interim,
      reply: this.reply,
      beepLine: this.beepLine,
      aside: this.aside,
      listening: this.listening,
      muted: this.muted,
      timerEndsAt: this.timerEndsAt,
      timerSeconds: this.timerSeconds,
      timerFlashUntil: this.timerFlashUntil,
      alarmAt: this.alarmAt,
      alarmRinging: this.alarmRinging,
      face: this.face,
      booting: this.boot,
      headManual: this.headManual,
    }
  }

  private emit(): void {
    this.snapshot = this.project()
    for (const fn of this.listeners) fn()
  }
}

export const robot = new Robot()
