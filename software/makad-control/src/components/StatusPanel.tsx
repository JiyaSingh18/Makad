import { useRef } from 'react'
import { LINK_INFO } from '../types.ts'
import { BEAT_BPM } from '../lib/audio.ts'
import { cls, formatClock, formatDate, formatRemain } from '../lib/format.ts'
import { PACK_NOMINAL_V, PACK_WH } from '../lib/power.ts'
import { robot } from '../sim/robot.ts'
import { useRobot } from '../hooks/useRobot.ts'

export default function StatusPanel() {
  const snap = useRobot()
  const secondsRef = useRef<HTMLInputElement>(null)
  const alarmRef = useRef<HTMLInputElement>(null)
  const remain = snap.timerEndsAt ? formatRemain(snap.timerEndsAt - snap.wall) : '--:--'
  const ringing = snap.alarmRinging || snap.wall < snap.timerFlashUntil
  const low = snap.soc < 0.25 || snap.voltage < 6.8

  return (
    <section className={cls('card panel-status', ringing && 'ringing')}>
      <div className="card-h">
        <h2>Status</h2>
        <span>INA226 · 2S</span>
      </div>
      <div className="pack">
        <div className="pack-top">
          <strong className={cls('num volts', low && 'hot')}>{snap.voltage.toFixed(2)} V</strong>
          <strong className="num">{Math.round(snap.soc * 100)}%</strong>
        </div>
        <div className="soc" aria-hidden="true">
          <i style={{ width: `${Math.round(snap.soc * 100)}%` }} />
        </div>
        <p className="pack-meta num">
          {snap.current.toFixed(2)} A · {snap.power.toFixed(1)} W · {snap.wh.toFixed(1)} Wh
        </p>
        <p className="pack-note">
          {PACK_NOMINAL_V.toFixed(1)} V nominal · {PACK_WH} Wh · cutoff 6.0 V
        </p>
      </div>

      <div className={cls('utilities', ringing && 'ringing')}>
        <div className="clock-block">
          <div className="num big-clock">{formatClock(snap.wall)}</div>
          <div className="pack-note">{formatDate(snap.wall)}</div>
        </div>
        <div className="util-row">
          <div>
            <span className="k">Timer</span>
            <strong className="num">{remain}</strong>
          </div>
          <div className="util-buttons">
            <button type="button" className="btn tiny primary" onClick={() => robot.armTimer(15)}>
              15s
            </button>
            <button type="button" className="btn tiny" onClick={() => robot.armTimer(60)}>
              1 min
            </button>
            <button type="button" className="btn tiny" onClick={() => robot.armTimer(300)}>
              5 min
            </button>
            {snap.timerEndsAt ? (
              <button type="button" className="btn tiny" onClick={() => robot.cancelTimer()}>
                Cancel
              </button>
            ) : null}
          </div>
        </div>
        <form
          className="util-row"
          onSubmit={(event) => {
            event.preventDefault()
            const seconds = Number(secondsRef.current?.value)
            if (Number.isFinite(seconds) && seconds >= 1) robot.armTimer(Math.min(86_400, Math.round(seconds)))
          }}
        >
          <input ref={secondsRef} type="number" min={1} max={86400} defaultValue={45} aria-label="Timer seconds" />
          <button type="submit" className="btn tiny">
            Start seconds
          </button>
        </form>
        <form
          className="util-row"
          onSubmit={(event) => {
            event.preventDefault()
            const time = alarmRef.current?.value
            if (time) robot.setAlarm(time)
          }}
        >
          <span className="k">Alarm {snap.alarmAt ?? '--:--'}</span>
          <input ref={alarmRef} type="time" aria-label="Alarm time" />
          <button type="submit" className="btn tiny">
            Set
          </button>
          {snap.alarmAt ? (
            <button type="button" className="btn tiny" onClick={() => robot.setAlarm(null)}>
              Clear
            </button>
          ) : null}
        </form>
        {ringing ? (
          <div className="alarm-banner">
            <strong>{snap.alarmRinging ? `Alarm ${snap.alarmAt}` : "Time's up"}</strong>
            <button type="button" className="btn tiny primary" onClick={() => robot.dismissAlert()}>
              Dismiss
            </button>
          </div>
        ) : null}
        <div className="vibe-row">
          <span className="k">Vibe</span>
          <button type="button" className={cls('btn tiny', snap.vibeOn && snap.vibeSource === 'beat' && 'active')} onClick={() => void robot.startVibe('beat')}>
            Beat {BEAT_BPM}
          </button>
          <button type="button" className={cls('btn tiny', snap.vibeOn && snap.vibeSource === 'mic' && 'active')} onClick={() => void robot.startVibe('mic')}>
            Mic
          </button>
          <button type="button" className="btn tiny" onClick={() => robot.stopVibe()} disabled={!snap.vibeOn}>
            Off
          </button>
          <div className="meter" aria-hidden="true">
            <i style={{ width: `${Math.round(snap.vibe * 100)}%` }} />
          </div>
        </div>
      </div>

      <div className="links">
        {LINK_INFO.map((link) => {
          const state = snap.links[link.id]
          const rtt = snap.rtt[link.id]
          return (
            <div key={link.id} className="link">
              <span className={cls('dot', state)} />
              <span className="link-id">{link.id}</span>
              <span>{link.name}</span>
              <span className="muted">{link.role}</span>
              <span className={cls('state', state)}>{state}</span>
              <span className="num muted">{rtt === null ? '—' : `${rtt.toFixed(1)} ms`}</span>
            </div>
          )
        })}
      </div>
      <p className="pack-note servo-line">
        Servos {snap.tempYaw.toFixed(1)} / {snap.tempPitch.toFixed(1)} / {snap.tempRoll.toFixed(1)}°C · Pi {snap.tempC0.toFixed(1)}°C
      </p>

      <div className="log" role="log" aria-label="Event log">
        {snap.events.length === 0 ? <p className="ghost">No events yet.</p> : null}
        {snap.events.map((entry) => (
          <p key={entry.id} className={entry.level}>
            <time className="num">{formatClock(entry.t)}</time>
            {entry.text}
          </p>
        ))}
      </div>
    </section>
  )
}
