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
}

export const BEAT_BPM = 96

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
  private mic: MediaStreamAudioSourceNode | null = null
  private micStream: MediaStream | null = null
  muted = false

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null
    const Ctx = window.AudioContext
    if (!Ctx) return null
    if (this.ctx) return this.ctx
    const ctx = new Ctx()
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
    const ctx = this.ensure()
    if (ctx && ctx.state === 'suspended') void ctx.resume()
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (this.out) this.out.gain.value = muted ? 0 : 1
  }

  play(id: BeepId): void {
    try {
      const ctx = this.ensure()
      if (!ctx || !this.music) return
      if (ctx.state === 'suspended') void ctx.resume()
      const t0 = ctx.currentTime + 0.01
      for (const note of SONGS[id]) this.tone(ctx, this.music, t0, note)
    } catch {
      /* speakers are optional */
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
    if (!ctx || !this.music) return
    if (ctx.state === 'suspended') void ctx.resume()
    this.mode = 'beat'
    this.nextNote = ctx.currentTime + 0.05
    this.stepIndex = 0
    window.clearInterval(this.beatTimer)
    this.beatTimer = window.setInterval(() => this.schedule(), 80)
    this.schedule()
  }

  private schedule(): void {
    const ctx = this.ctx
    const dest = this.music
    if (!ctx || !dest || this.mode !== 'beat') return
    const step = 60 / BEAT_BPM / 2
    while (this.nextNote < ctx.currentTime + 0.25) {
      const index = this.stepIndex++
      if (index % 2 === 0) this.kick(ctx, dest, this.nextNote)
      else this.hat(ctx, dest, this.nextNote)
      if (index % 8 === 0) this.bass(ctx, dest, this.nextNote, 98)
      if (index % 8 === 4) this.bass(ctx, dest, this.nextNote, 146)
      this.nextNote += step
    }
  }

  private kick(ctx: AudioContext, dest: AudioNode, time: number): void {
    this.tone(ctx, dest, time, { t: 0, f: 160, to: 48, d: 0.16, g: 0.28 })
  }

  private bass(ctx: AudioContext, dest: AudioNode, time: number, freq: number): void {
    this.tone(ctx, dest, time, { t: 0, f: freq, d: 0.18, wave: 'triangle', g: 0.08 })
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
      if (!navigator.mediaDevices?.getUserMedia) return false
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
  }

  private stopBeat(): void {
    window.clearInterval(this.beatTimer)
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
    if (!this.analyser || this.mode === 'off') return 0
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
