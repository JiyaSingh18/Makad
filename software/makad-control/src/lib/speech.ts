import { audio } from './audio.ts'
import { robot } from '../sim/robot.ts'

class Speech {
  private rec: SpeechRecognition | null = null
  private want = false

  get supported(): boolean {
    return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  }

  toggle(): void {
    if (!this.supported) {
      robot.warn('This browser has no speech recognition. Type a command.')
      return
    }
    if (this.want) {
      this.want = false
      try {
        this.rec?.stop()
      } catch {
        /* already stopped */
      }
      robot.setListening(false)
      return
    }
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Ctor) return
    if (!this.rec) {
      const rec = new Ctor()
      rec.continuous = true
      rec.interimResults = true
      rec.lang = 'en-US'
      rec.onresult = (event) => {
        let interim = ''
        let finalText = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript ?? ''
          if (event.results[i].isFinal) finalText += piece
          else interim += piece
        }
        if (interim) robot.setInterim(interim)
        if (finalText.trim()) robot.hear(finalText.trim())
      }
      rec.onerror = (event) => {
        if (event.error === 'no-speech' || event.error === 'aborted') return
        this.want = false
        robot.setListening(false)
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          robot.warn('Microphone blocked. Type a command instead.')
        } else if (event.error === 'network') {
          robot.warn('Speech service unreachable. Type a command instead.')
        } else {
          robot.warn('Speech input stopped. Type a command instead.')
        }
      }
      rec.onend = () => {
        if (!this.want) {
          robot.setListening(false)
          return
        }
        try {
          rec.start()
        } catch {
          this.want = false
          robot.setListening(false)
        }
      }
      this.rec = rec
    }
    this.want = true
    audio.unlock()
    audio.play('listen')
    robot.setListening(true)
    try {
      this.rec.start()
    } catch {
      this.want = false
      robot.setListening(false)
      robot.warn('Speech input is already running, or this page blocked it.')
    }
  }
}

export const speech = new Speech()
