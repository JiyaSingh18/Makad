export type BeepId =
  | 'online'
  | 'ack'
  | 'happy'
  | 'curious'
  | 'sleepy'
  | 'excited'
  | 'sad'
  | 'angry'
  | 'love'
  | 'come'
  | 'follow'
  | 'stop'
  | 'time'
  | 'timer'
  | 'alarm'
  | 'dance'
  | 'lost'
  | 'status'
  | 'unknown'
  | 'listen'
  | 'vibe'
  | 'identity'
  | 'patrol'

export const BEEP_GLYPH: Record<BeepId, string> = {
  online: 'bweep · bwip',
  ack: 'chirp',
  happy: 'bwee · bweep · bip',
  curious: 'boop · bwee?',
  sleepy: 'mrrr · bip',
  excited: 'brip · brip · bwee',
  sad: 'bwooo · oop',
  angry: 'brrt · brrt',
  love: 'bwee · ooh · bip',
  come: 'bwip · bwip · sweep',
  follow: 'bloop · bleep · bloop',
  stop: 'boop',
  time: 'bip · bip · bip · boop',
  timer: 'bip · bweep',
  alarm: 'bree · bree · bree',
  dance: 'bwee · bip · bweep · yay',
  lost: 'bwoop · … · bwoop',
  status: 'bip · boop · bip',
  unknown: 'bwoh?',
  listen: 'bwee?',
  vibe: 'dun · dun · tss',
  identity: 'bweep · M4',
  patrol: 'bloop · bloop · sweep',
}

export const BEAT_BPM = 96

export const SOUNDBOARD: readonly { id: BeepId; label: string }[] = [
  { id: 'ack', label: 'Ack' },
  { id: 'happy', label: 'Happy' },
  { id: 'curious', label: 'Curious' },
  { id: 'sleepy', label: 'Sleepy' },
  { id: 'excited', label: 'Excited' },
  { id: 'sad', label: 'Sad' },
  { id: 'angry', label: 'Angry' },
  { id: 'love', label: 'Love' },
  { id: 'come', label: 'Come' },
  { id: 'follow', label: 'Follow' },
  { id: 'patrol', label: 'Patrol' },
  { id: 'dance', label: 'Dance' },
  { id: 'stop', label: 'Stop' },
  { id: 'listen', label: 'Listen' },
  { id: 'identity', label: 'Name' },
  { id: 'time', label: 'Time' },
  { id: 'timer', label: 'Timer' },
  { id: 'alarm', label: 'Alarm' },
  { id: 'lost', label: 'Lost' },
  { id: 'unknown', label: 'Huh' },
  { id: 'vibe', label: 'Vibe' },
  { id: 'online', label: 'Online' },
]

interface Note {
  t: number
  f: number
  d: number
  to?: number
  wave?: OscillatorType
  g?: number
}

function blips(freqs: number[], step = 0.09, wave: OscillatorType = 'square', g = 0.07): Note[] {
  return freqs.map((f, i) => ({ t: i * step, f, d: step * 0.8, wave, g }))
}

const SONGS: Record<BeepId, Note[]> = {
  online: [
    { t: 0, f: 240, to: 720, d: 0.16, g: 0.16 },
    { t: 0.15, f: 880, d: 0.07, wave: 'square', g: 0.06 },
  ],
  ack: [{ t: 0, f: 660, to: 880, d: 0.1, wave: 'square', g: 0.06 }],
  happy: blips([520, 700, 920], 0.08),
  curious: [
    { t: 0, f: 420, d: 0.08, wave: 'square', g: 0.05 },
    { t: 0.1, f: 640, to: 760, d: 0.14, g: 0.08 },
  ],
  sleepy: [{ t: 0, f: 320, to: 180, d: 0.28, g: 0.08 }],
  excited: [
    { t: 0, f: 500, to: 1200, d: 0.12, wave: 'square', g: 0.05 },
    { t: 0.12, f: 990, d: 0.06, wave: 'square', g: 0.05 },
    { t: 0.2, f: 1320, d: 0.08, wave: 'square', g: 0.05 },
  ],
  sad: [{ t: 0, f: 360, to: 140, d: 0.32, g: 0.1 }],
  angry: [
    { t: 0, f: 140, d: 0.12, wave: 'square', g: 0.08 },
    { t: 0.14, f: 110, d: 0.16, wave: 'square', g: 0.08 },
  ],
  love: blips([523, 659, 784], 0.12, 'sine', 0.1),
  come: [
    { t: 0, f: 740, d: 0.06, wave: 'square', g: 0.05 },
    { t: 0.08, f: 740, d: 0.06, wave: 'square', g: 0.05 },
    { t: 0.16, f: 360, to: 980, d: 0.18, g: 0.1 },
  ],
  follow: blips([500, 500, 780], 0.1),
  patrol: blips([420, 420, 680, 840], 0.1),
  stop: [{ t: 0, f: 180, d: 0.14, wave: 'square', g: 0.08 }],
  time: blips([660, 660, 660, 880], 0.1, 'sine', 0.09),
  timer: blips([600, 840], 0.11),
  alarm: blips([920, 660, 920, 660, 920, 660], 0.08),
  dance: blips([523, 659, 784, 1046], 0.09, 'square', 0.05),
  lost: [
    { t: 0, f: 200, to: 120, d: 0.16, wave: 'square', g: 0.07 },
    { t: 0.22, f: 160, d: 0.14, wave: 'square', g: 0.06 },
  ],
  status: blips([440, 554, 440], 0.11, 'sine', 0.09),
  unknown: [{ t: 0, f: 300, to: 180, d: 0.16, wave: 'square', g: 0.06 }],
  listen: [{ t: 0, f: 620, to: 860, d: 0.12, g: 0.09 }],
  vibe: [{ t: 0, f: 180, d: 0.08, wave: 'square', g: 0.06 }],
  identity: [
    { t: 0, f: 440, to: 880, d: 0.12, g: 0.1 },
    { t: 0.14, f: 660, d: 0.1, wave: 'square', g: 0.05 },
  ],
}

type Wave = 'sine' | 'square' | 'triangle'

function hasWebAudio(): boolean {
  return typeof globalThis.AudioContext === 'function'
}

function synthWav(notes: Note[], sampleRate = 22050): string {
  const end = notes.reduce((m, n) => Math.max(m, n.t + n.d), 0) + 0.05
  const length = Math.max(1, Math.floor(end * sampleRate))
  const samples = new Float32Array(length)
  for (const note of notes) {
    const start = Math.floor(note.t * sampleRate)
    const dur = Math.floor(note.d * sampleRate)
    const wave: Wave = note.wave === 'square' || note.wave === 'triangle' ? note.wave : 'sine'
    const peak = note.g ?? 0.08
    for (let i = 0; i < dur; i++) {
      const u = i / dur
      const env = Math.sin(Math.min(1, u * 4) * Math.PI) * (1 - u)
      const freq = note.to ? note.f * Math.pow(note.to / note.f, u) : note.f
      const phase = (2 * Math.PI * freq * i) / sampleRate
      let s = Math.sin(phase)
      if (wave === 'square') s = s >= 0 ? 1 : -1
      if (wave === 'triangle') s = (2 / Math.PI) * Math.asin(Math.sin(phase))
      const idx = start + i
      if (idx >= 0 && idx < length) samples[idx] += s * peak * 4 * env
    }
  }
  const pcm = BufferLike(length)
  for (let i = 0; i < length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]))
    pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff
  }
  return wavDataUri(pcm, sampleRate)
}

function BufferLike(length: number): Int16Array {
  return new Int16Array(length)
}

function wavDataUri(pcm: Int16Array, sampleRate: number): string {
  const bytes = pcm.length * 2
  const buf = new ArrayBuffer(44 + bytes)
  const view = new DataView(buf)
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i))
  }
  write(0, 'RIFF')
  view.setUint32(4, 36 + bytes, true)
  write(8, 'WAVE')
  write(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  write(36, 'data')
  view.setUint32(40, bytes, true)
  let offset = 44
  for (let i = 0; i < pcm.length; i++) {
    view.setInt16(offset, pcm[i], true)
    offset += 2
  }
  const raw = new Uint8Array(buf)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < raw.length; i += chunk) {
    binary += String.fromCharCode(...raw.subarray(i, i + chunk))
  }
  const b64 = typeof btoa === 'function' ? btoa(binary) : ''
  return `data:audio/wav;base64,${b64}`
}

class AudioBus {
  private ctx: AudioContext | null = null
  private music: GainNode | null = null
  private out: GainNode | null = null
  private analyser: AnalyserNode | null = null
  private bins: Uint8Array<ArrayBuffer> | null = null
  private noise: AudioBuffer | null = null
  private beatTimer = 0
  private nextNote = 0
  private stepIndex = 0
  private mode: 'off' | 'beat' | 'mic' = 'off'
  private opened = false
  private pending: BeepId | null = null
  private mic: MediaStreamAudioSourceNode | null = null
  private micStream: MediaStream | null = null
  private pulse = 0
  muted = false

  private ensure(): AudioContext | null {
    if (!hasWebAudio()) return null
    if (this.ctx) return this.ctx
    const ctx = new AudioContext()
    const music = ctx.createGain()
    const out = ctx.createGain()
    const analyser = ctx.createAnalyser()
    music.gain.value = 1
    out.gain.value = this.muted ? 0 : 1
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.62
    music.connect(out)
    music.connect(analyser)
    out.connect(ctx.destination)
    this.ctx = ctx
    this.music = music
    this.out = out
    this.analyser = analyser
    return ctx
  }

  unlock(): void {
    this.opened = true
    const ctx = this.ensure()
    if (ctx && ctx.state === 'suspended') void ctx.resume()
    if (this.pending) {
      const id = this.pending
      this.pending = null
      this.play(id)
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (this.out) this.out.gain.value = muted ? 0 : 1
  }

  play(id: BeepId): void {
    try {
      if (hasWebAudio() && !this.opened) {
        this.pending = id
        return
      }
      const ctx = this.ensure()
      if (ctx && this.music) {
        if (ctx.state === 'suspended') void ctx.resume()
        const t0 = ctx.currentTime + 0.01
        for (const note of SONGS[id]) this.tone(ctx, this.music, t0, note)
        return
      }
      if (this.muted) return
      void this.playNative(SONGS[id])
    } catch {
      /* speakers are optional */
    }
  }

  private async playNative(notes: Note[]): Promise<void> {
    try {
      const uri = synthWav(notes)
      if (uri.endsWith('base64,')) return
      const { createAudioPlayer } = await import('expo-audio')
      const player = createAudioPlayer({ uri })
      player.play()
      setTimeout(() => {
        try {
          player.remove()
        } catch {
          /* already released */
        }
      }, 1800)
    } catch {
      /* native audio is optional */
    }
  }

  private tone(ctx: AudioContext, dest: AudioNode, t0: number, note: Note): void {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const start = t0 + note.t
    const dur = note.d
    osc.type = note.wave ?? 'sine'
    osc.frequency.setValueAtTime(Math.max(40, note.f), start)
    if (note.to && note.to > 0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, note.to), start + dur)
    const peak = note.g ?? 0.08
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(peak, start + Math.min(0.02, dur * 0.4))
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
    osc.connect(gain)
    gain.connect(dest)
    osc.start(start)
    osc.stop(start + dur + 0.02)
  }

  startBeat(): void {
    this.stopMic()
    const ctx = this.ensure()
    if (ctx && this.music) {
      if (ctx.state === 'suspended') void ctx.resume()
      this.mode = 'beat'
      this.nextNote = ctx.currentTime + 0.05
      this.stepIndex = 0
      clearInterval(this.beatTimer)
      this.beatTimer = setInterval(() => this.schedule(), 80) as unknown as number
      this.schedule()
      return
    }
    this.mode = 'beat'
    this.stepIndex = 0
    clearInterval(this.beatTimer)
    const stepMs = (60 / BEAT_BPM / 2) * 1000
    this.beatTimer = setInterval(() => {
      this.pulse = this.stepIndex % 2 === 0 ? 1 : 0.35
      if (!this.muted && this.stepIndex % 2 === 0) void this.playNative([{ t: 0, f: 140, to: 48, d: 0.12, g: 0.2 }])
      this.stepIndex += 1
    }, stepMs) as unknown as number
  }

  private schedule(): void {
    const ctx = this.ctx
    const dest = this.music
    if (!ctx || !dest || this.mode !== 'beat') return
    const step = 60 / BEAT_BPM / 2
    while (this.nextNote < ctx.currentTime + 0.25) {
      const index = this.stepIndex++
      if (index % 2 === 0) this.tone(ctx, dest, this.nextNote, { t: 0, f: 160, to: 48, d: 0.16, g: 0.28 })
      else this.hat(ctx, dest, this.nextNote)
      if (index % 8 === 0) this.tone(ctx, dest, this.nextNote, { t: 0, f: 98, d: 0.18, wave: 'triangle', g: 0.08 })
      if (index % 8 === 4) this.tone(ctx, dest, this.nextNote, { t: 0, f: 146, d: 0.18, wave: 'triangle', g: 0.08 })
      this.nextNote += step
    }
  }

  private hat(ctx: AudioContext, dest: AudioNode, time: number): void {
    if (!this.noise) {
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      this.noise = buffer
    }
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = 7000
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.04, time)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(dest)
    src.start(time)
    src.stop(time + 0.05)
  }

  async startMic(): Promise<boolean> {
    try {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return false
      const ctx = this.ensure()
      if (!ctx || !this.analyser) return false
      await ctx.resume()
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      this.stopBeat()
      this.stopMic()
      const src = ctx.createMediaStreamSource(stream)
      src.connect(this.analyser)
      this.mic = src
      this.micStream = stream
      this.mode = 'mic'
      return true
    } catch {
      return false
    }
  }

  stopVibe(): void {
    this.stopBeat()
    this.stopMic()
    this.mode = 'off'
    this.pulse = 0
  }

  private stopBeat(): void {
    clearInterval(this.beatTimer)
    this.beatTimer = 0
    if (this.mode === 'beat') this.mode = 'off'
  }

  private stopMic(): void {
    this.mic?.disconnect()
    this.mic = null
    this.micStream?.getTracks().forEach((track) => track.stop())
    this.micStream = null
    if (this.mode === 'mic') this.mode = 'off'
  }

  level(): number {
    if (this.mode === 'off') return 0
    if (this.mode === 'beat' && !this.analyser) {
      this.pulse *= 0.86
      return this.pulse
    }
    if (!this.analyser) return this.mode === 'beat' ? 0.4 : 0
    const bins = this.analyser.frequencyBinCount
    if (!this.bins || this.bins.length !== bins) this.bins = new Uint8Array(bins)
    this.analyser.getByteFrequencyData(this.bins)
    let energy = 0
    const hi = Math.min(8, bins)
    for (let i = 1; i < hi; i++) energy += this.bins[i]
    return Math.min(1, energy / ((hi - 1) * 170))
  }
}

export const audio = new AudioBus()

export function speechRecognitionAvailable(): boolean {
  if (typeof window === 'undefined') return false
  const w = window as Window & { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition)
}
