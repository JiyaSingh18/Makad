# Makad Control

Companion console for **Makad** (M4K4-D, nicknamed M4), the cyberpunk astromech from the [M4K4-D](https://github.com/Avinier/M4K4-D) design project. The page is a static simulator. It needs no server and no API keys. Point it at a WebSocket later and the same controls talk to the Raspberry Pi 5 (controller C0).

Open it, click once so the speaker can start, and Makad wakes up: the head was down, the eyes open, and the droid looks around.

## Run it

```bash
npm install
npm run dev
```

The console is at [http://127.0.0.1:43123](http://127.0.0.1:43123).

```bash
npm test
npm run build
```

`npm run build` typechecks, writes `dist/`, and copies a single self-contained page to `makad-control.html` at the repo root. Double-click that file to run it offline. Fonts, CSS, and script are inlined.

A two-minute pass for the panel:

1. Let the eyes finish waking. Move the pointer over the screen — the pupils follow.
2. Tap **Happy**, **Love**, and **Angry**. Each one changes the eyes, the head pose, and the beep line.
3. Type `what time is it` and `set a timer for 1 minute`. The translation sits under the beeps. **15s** is the short timer.
4. Press **Come here**. Makad drives up and holds between 0.6 m and 0.9 m. Drag the floor to move yourself, then press **Follow me**.
5. Press **Dance**. The base spins in place under the 0.5 m/s wheel cap, and the eyes go excited.
6. Drag yaw, pitch, and roll. The head model uses the same angles. **WASD** (or the arrows) drive; **space** stops. Forward is capped at 0.5 m/s, and the pack voltage sags while the motors run.
7. Press **Beat 96**. The eyes pulse with the onboard beat. **Mic** uses the room if the browser allows it.

## What is on the screen

- **Eyes.** Idle, happy, curious, sleepy, excited, sad, angry, and love. Blinks, idle look-around, and pointer tracking. **Track face** uses the browser `FaceDetector` when it exists, and falls back to the pointer when it does not. No model is downloaded.
- **Head.** Yaw is the ST3215-HS (−110° to 110°). Pitch and roll are the STS3045M pair (pitch −30° to 40°, roll −35° to 35°). Positive yaw looks to Makad’s right. Positive pitch looks up. Positive roll drops Makad’s right side.
- **Drive.** Differential base, 84 mm wheels, 170 mm track, MOT3001-style cap of 0.5 m/s at each wheel. The map is 4 m by 3 m. Come-here stops inside 0.6–0.9 m. Follow holds about a metre and gives up past 3 m. The operator walks on their own during follow; drag the floor to place them, which pauses the walk for a moment.
- **Voice.** Typed commands run immediately. The microphone requires a wake word: Makad, M4K4, or M4 (a few mishearings are accepted). Replies are WebAudio chirps plus a written translation. Chrome’s recognizer uses Google’s network service, so the text box is the reliable path in a room without a connection. `file://` can also block the mic.
- **Status.** A simulated 2S 18650 pack (18 Wh, 7.2 V nominal, 8.4 V full, 6.0 V cutoff) with an INA226-style voltage, current, and power readout. C0, D1, C2, and C3 show link health over the virtual RS-422 bus. Servo and Pi temperatures drift with load. The log is newest first.
- **Utilities.** Clock, timer, alarm (rings when that minute begins), and vibe-to-music. The beat stays inside the page. The mic is analysed and is not played back through the speakers.

The first click or key unlocks the audio context. **Sound on** mutes the speaker only. The beat meter still sees the audio.

## WebSocket protocol (v1)

Connect from the header. The last URL is stored in `localStorage` under `makad.ws`. The suggested bench address is `ws://192.168.4.1:8765`.

Frames are JSON text. The console keeps simulating motion, battery, and servos until C0 sends telemetry for that field. A pose is trusted for 1 s, and battery, links, and servos for 1.2 s. After that the preview resumes, so a quiet bridge does not freeze the demo.

### Console → C0

```json
{
  "v": 1,
  "src": "makad-control",
  "id": "c-12",
  "ts": 1733184000000,
  "type": "command",
  "cmd": "drive",
  "args": { "linear": 0.2, "angular": -0.4 }
}
```

| `cmd` | `args` | When |
| --- | --- | --- |
| `drive` | `linear` m/s, `angular` rad/s | 10 Hz while the socket is open |
| `mode` | `mode`: `manual`, `come_here`, `follow`, `dance` | Mode changes |
| `head` | `yaw`, `pitch`, `roll` in degrees | Slider or look command |
| `emotion` | `emotion` | Emotion changes |
| `timer` | `seconds` | Timer armed |
| `alarm` | `time` as `HH:MM` | Alarm set |
| `vibe` | `on` boolean | Beat on or off |
| `ping` | none | Every 2 s. Reply with `pong` and the same `id` |

`linear` is positive forward. `angular` is positive counter-clockwise (a left turn). Wheel speed is limited so neither wheel exceeds 0.5 m/s. Head `yaw` is positive toward Makad’s right, which is the opposite sign from drive `angular`.

High-level `mode` frames and the `drive` / `head` / `emotion` stream are both sent, so a thin bridge can forward `drive` to C3 and `head` to C2 without parsing English.

### C0 → console

`pong` echoes the ping id. `ack` may echo a command id and `ok`. `event` appends a log line (`text`, optional `level`: `info` or `warn`).

```json
{
  "v": 1,
  "src": "c0",
  "type": "telemetry",
  "battery": { "voltage": 7.82, "current": 0.4, "soc": 0.8 },
  "links": { "C0": "ok", "D1": "ok", "C2": "degraded", "C3": "ok" },
  "servos": {
    "yaw": { "deg": 12, "tempC": 34 },
    "pitch": { "deg": -4, "tempC": 31 },
    "roll": { "deg": 0, "tempC": 30 }
  },
  "pose": { "x": 0.2, "y": 1.0, "theta": 0.4 },
  "emotion": "curious"
}
```

`soc` is 0 to 1. Pose `x` is to Makad’s right, `y` is forward, and `theta` is radians from +y. Link values are `ok`, `degraded`, or `down`. Link keys may be lower case. Unknown frames are ignored.

### Bench bridge

On the Pi, or on a laptop standing in for C0:

```bash
pip install websockets
python scripts/c0_bridge.py
```

That process listens on `0.0.0.0:8765`, prints every command, answers `ping` with `pong`, and acks the rest. It does not send a pose, so this page keeps moving the simulated base. When the real base reports a pose, add a `telemetry` frame and the map will follow C0 instead.

## Commands the parser accepts

Wake words are required on the microphone and optional when typing. A few that work: `Makad come here`, `follow me`, `stop`, `dance`, `be happy`, `look left`, `tilt right`, `look up`, `what time is it`, `set a timer for 1 minute`, `set an alarm for 7:30`, `play music`, `who are you`, `battery`, `go forward`, `turn left`.

## Layout of the code

`src/sim/robot.ts` is the simulator and the socket. `src/lib/kinematics.ts` is the differential drive and the come-here / follow seek. `src/lib/power.ts` is the pack model. `src/lib/protocol.ts` is the frame codec. `src/lib/parseCommand.ts` is the phrase parser. `src/lib/audio.ts` is the chirps and the beat. Panels live in `src/components/`.

## Hardware this console is standing in for

C0 is the Raspberry Pi 5 (behaviour and perception). D1 is the ESP32-S3 on the 4.3 inch eye LCD. C2 is the head ESP32-S3 (yaw ST3215-HS, pitch and roll STS3045M). C3 is the base ESP32-S3 (MOT3001 gearmotors). They share a differential UART over RS-422. The pack is a 2S 18650, 7.2 V nominal, 18 Wh, watched by an INA226. The body has four microphones and a speaker. The head has a Pi Camera and a status LED, and no mouth.
