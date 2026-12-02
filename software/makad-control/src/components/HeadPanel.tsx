import { eyeColor } from '../lib/eyeColor.ts'
import { robot } from '../sim/robot.ts'
import { useRobot } from '../hooks/useRobot.ts'

function Axis({
  label,
  part,
  min,
  max,
  value,
  temp,
  left,
  right,
  onChange,
}: {
  label: string
  part: string
  min: number
  max: number
  value: number
  temp: number
  left: string
  right: string
  onChange: (value: number) => void
}) {
  return (
    <label className="axis">
      <span className="axis-top">
        <span>
          <strong>{label}</strong>
          <small>{part}</small>
        </span>
        <span className="num">
          {value.toFixed(0)}° · {temp.toFixed(1)}°C
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        aria-label={`${label} ${part}`}
        aria-valuetext={`${value.toFixed(0)} degrees`}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="axis-ends">
        <i>{left}</i>
        <i>{right}</i>
      </span>
    </label>
  )
}

export default function HeadPanel() {
  const snap = useRobot()
  const closed = Math.max(0.08, 1 - snap.blink * 0.9)
  return (
    <section className="card panel-head">
      <div className="card-h">
        <h2>Head</h2>
        <span>C2 · {snap.headManual ? 'manual' : 'expressive'}</span>
      </div>
      <div className="head-layout">
        <div className="stage" aria-hidden="true">
          <div className="shadow" />
          <div className="pedestal" />
          <div className="gimbal yaw" style={{ transform: `rotateY(${-snap.yaw}deg)` }}>
            <div className="gimbal pitch" style={{ transform: `rotateX(${-snap.pitch}deg)` }}>
              <div className="gimbal roll" style={{ transform: `rotateZ(${snap.roll}deg)` }}>
                <div className="head-box">
                  <div className="backplate" />
                  <div className="cheek left" />
                  <div className="cheek right" />
                  <div className="crown" />
                  <div className="head-shell">
                    <i className="lens head-lens" />
                    <i className={`led head-led ${snap.led}`} />
                    <div className="face-screen">
                      <div
                        className={`mini-eyes ${snap.emotion}`}
                        style={{
                          color: eyeColor(snap.emotion),
                          transform: `translate(${snap.gazeX * 5}px, ${snap.gazeY * 4}px) scaleY(${closed})`,
                        }}
                      >
                        <i />
                        <i />
                      </div>
                    </div>
                    <div className="chin" />
                  </div>
                </div>
              </div>
            </div>
            <div className="neck" />
          </div>
        </div>
        <div className="axes">
          <Axis
            label="Yaw"
            part="ST3215-HS"
            min={-110}
            max={110}
            value={snap.yawTarget}
            temp={snap.tempYaw}
            left="Left"
            right="Right"
            onChange={(yaw) => robot.setHead({ yaw })}
          />
          <Axis
            label="Pitch"
            part="STS3045M"
            min={-30}
            max={40}
            value={snap.pitchTarget}
            temp={snap.tempPitch}
            left="Down"
            right="Up"
            onChange={(pitch) => robot.setHead({ pitch })}
          />
          <Axis
            label="Roll"
            part="STS3045M"
            min={-35}
            max={35}
            value={snap.rollTarget}
            temp={snap.tempRoll}
            left="Left"
            right="Right"
            onChange={(roll) => robot.setHead({ roll })}
          />
          <button type="button" className="btn" onClick={() => robot.centerHead()}>
            Center head
          </button>
        </div>
      </div>
    </section>
  )
}
