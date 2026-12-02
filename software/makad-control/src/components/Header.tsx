import { cls, formatClock } from '../lib/format.ts'
import { robot } from '../sim/robot.ts'
import { useRobot } from '../hooks/useRobot.ts'

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#10140f" stroke="#CDF505" strokeOpacity="0.45" />
      <rect x="6" y="7" width="7" height="18" rx="3.5" fill="#CDF505" />
      <rect x="19" y="7" width="7" height="18" rx="3.5" fill="#CDF505" />
    </svg>
  )
}

export default function Header() {
  const snap = useRobot()
  const link =
    snap.conn === 'simulator'
      ? 'Simulator'
      : snap.wsStatus === 'connected'
        ? 'C0 linked'
        : snap.wsStatus === 'connecting'
          ? 'Linking'
          : 'Link down'
  return (
    <header className="top">
      <div className="brand">
        <Mark />
        <div>
          <div className="wordmark">Makad Control</div>
          <div className="sub">M4K4-D · companion console</div>
        </div>
      </div>
      <div className={cls('pill', snap.conn === 'websocket' && snap.wsStatus === 'connected' && 'good', snap.wsStatus === 'error' && 'bad')}>
        {link}
      </div>
      <div className="top-tools">
        <button type="button" className={cls('btn tiny', snap.muted && 'active')} aria-pressed={snap.muted} onClick={() => robot.toggleMute()}>
          {snap.muted ? 'Sound off' : 'Sound on'}
        </button>
        <div className="mini-pack" title="INA226 bus voltage">
          <span className="num">{snap.voltage.toFixed(2)} V</span>
          <span className="bar" aria-hidden="true">
            <i style={{ width: `${Math.round(snap.soc * 100)}%` }} />
          </span>
          <span className="num">{Math.round(snap.soc * 100)}%</span>
        </div>
        <time className="num clock">{formatClock(snap.wall)}</time>
        <button type="button" className="btn primary tiny" onClick={() => robot.setConnectOpen(true)}>
          Connect
        </button>
      </div>
    </header>
  )
}
