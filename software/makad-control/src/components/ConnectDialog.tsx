import { useEffect, useRef } from 'react'
import { robot } from '../sim/robot.ts'
import { useRobot } from '../hooks/useRobot.ts'

export default function ConnectDialog() {
  const snap = useRobot()
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (snap.connectOpen && !dialog.open) dialog.showModal()
    if (!snap.connectOpen && dialog.open) dialog.close()
  }, [snap.connectOpen])

  return (
    <dialog
      ref={ref}
      aria-labelledby="connect-title"
      onClose={() => {
        if (robot.get().connectOpen) robot.setConnectOpen(false)
      }}
    >
      <form
        className="dialog-body"
        onSubmit={(event) => {
          event.preventDefault()
          robot.connect(snap.wsUrl)
        }}
      >
        <div className="card-h">
          <h2 id="connect-title">Connect to C0</h2>
          <button type="button" className="btn tiny" onClick={() => robot.setConnectOpen(false)}>
            Close
          </button>
        </div>
        <p>
          Simulator is the presentation mode. When the Pi 5 bridge is on the bench, point this console at its WebSocket.
          Commands go out as JSON. The floor keeps moving here until C0 sends a pose.
        </p>
        <label className="url-field">
          WebSocket URL
          <input
            type="url"
            inputMode="url"
            spellCheck={false}
            value={snap.wsUrl}
            onChange={(event) => robot.setWsUrl(event.target.value)}
            placeholder="ws://192.168.4.1:8765"
          />
        </label>
        <p className="hint">
          {snap.wsStatus === 'connected'
            ? `Connected to ${snap.wsUrl}`
            : snap.wsStatus === 'connecting'
              ? 'Opening the socket…'
              : snap.wsError || 'Frames are version 1. Drive is metres per second, head is degrees. The README has the full set.'}
        </p>
        <div className="dialog-actions">
          <button type="submit" className="btn primary" disabled={snap.wsStatus === 'connecting'}>
            {snap.wsStatus === 'connected' ? 'Reconnect' : 'Connect'}
          </button>
          <button type="button" className="btn" onClick={() => robot.disconnect()}>
            Use simulator
          </button>
        </div>
      </form>
    </dialog>
  )
}
