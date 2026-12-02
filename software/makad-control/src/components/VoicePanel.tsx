import { useState } from 'react'
import { speech } from '../lib/speech.ts'
import { cls } from '../lib/format.ts'
import { robot } from '../sim/robot.ts'
import { useRobot } from '../hooks/useRobot.ts'

const EXAMPLES = [
  'Makad, come here',
  'Be happy',
  'What time is it?',
  'Set a timer for 1 minute',
  'Dance',
  'Follow me',
]

export default function VoicePanel() {
  const snap = useRobot()
  const [draft, setDraft] = useState('')

  return (
    <section className="card panel-voice">
      <div className="card-h">
        <h2>Voice</h2>
        <span>{snap.listening ? 'Listening' : 'Wake word on the mic'}</span>
      </div>
      <div className="transcript" aria-live="polite">
        <p className="who">You</p>
        <p className={cls('heard', !snap.heard && !snap.interim && 'ghost')}>
          {snap.interim || snap.heard || (snap.reply ? '—' : 'Try “Makad, come here”')}
        </p>
        <p className="who">Makad</p>
        <p className="beep-line">{snap.beepLine || 'bwee?'}</p>
        <p className="reply">{snap.reply || 'Beeps are the voice. This line is the translation.'}</p>
        {snap.aside ? <p className="aside">{snap.aside}</p> : null}
      </div>
      <form
        className="ask"
        onSubmit={(event) => {
          event.preventDefault()
          robot.submit(draft)
          setDraft('')
        }}
      >
        <input
          type="text"
          value={draft}
          placeholder="Type a command"
          aria-label="Command"
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" className="btn primary">
          Send
        </button>
        <button
          type="button"
          className={cls('btn', snap.listening && 'active')}
          aria-pressed={snap.listening}
          disabled={!snap.speechSupported}
          onClick={() => speech.toggle()}
        >
          {snap.listening ? 'Stop mic' : 'Listen'}
        </button>
      </form>
      <p className="hint">
        {snap.speechSupported
          ? 'Mic commands need a wake word: M4, M4K4, or Makad. Typing does not. Chrome’s recognizer uses the network.'
          : 'This browser has no speech recognition. Type a command — it runs locally.'}
      </p>
      <div className="chips">
        {EXAMPLES.map((phrase) => (
          <button key={phrase} type="button" className="chip" onClick={() => robot.submit(phrase)}>
            {phrase}
          </button>
        ))}
      </div>
    </section>
  )
}
