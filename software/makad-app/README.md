# Makad Control

iPhone companion for **Makad** (M4K4-D). The app boots in **simulator mode**. No robot, radio, or account is required for the faculty demo. The same eyes, drive, head, voice grammar, and WebSocket protocol v1 live in the web console at [`software/makad-control`](../makad-control).

## Run it

```bash
cd software/makad-app
npm install
npx expo start
```

`npm run typecheck` is `tsc --noEmit`. `npm run web` opens the Expo web dev server.

The committed static export is `web-dist/`. From this directory:

```bash
npx expo export -p web --output-dir web-dist
npx serve web-dist
```

Vercel can deploy this folder as-is. `vercel.json` points at `web-dist` and does not run a build. Set the project root to `software/makad-app`.

## What is in the app

- **Pairing.** A simulated BLE and Wi-Fi scan, plus **Use simulator**.
- **Home.** Live eyes, mood, 2S pack, and C0 / D1 / C2 / C3 link pills.
- **Face.** Eight moods, an eye designer (size, colour, shape), and a synthesized astromech soundboard.
- **Head.** Roll, pitch, and yaw, plus tilt-to-steer from the phone gyroscope.
- **Drive.** Virtual joystick, speed cap, top-down map, Come here, Follow me, Patrol, and Dance. Come-here holds between 0.6 m and 0.9 m. Follow gives up past 3 m. Wheels stay at or under 0.5 m/s.
- **Talk.** Typed commands, the M4 / M4K4 / Makad wake words for the microphone, and spoken replies when the phone allows it.
- **Vision.** A simulated face track. The phone camera opens only after a tap, and a denied permission leaves the simulated view up.
- **Routines.** Chains of look, move, emote, beep, and wait, saved on the phone.
- **Utilities.** Clock, timer, alarm, and a 96 BPM vibe.
- **Telemetry and diagnostics.** Pack voltage and current, servo temperatures, wheel speeds, a filtered event log, and a simulated self-test of each controller and servo.
- **Settings.** Simulator or a WebSocket URL to C0 (default `ws://192.168.4.1:8765`), units, haptics, theme, and the hardware list.

## TestFlight

Apple and Expo credentials are **not** in this repo. `eas.json` leaves the submit profile empty so EAS can use the account you are logged in with.

```bash
npm install -g eas-cli
eas login
eas build -p ios --profile production
eas submit -p ios
```

The production profile builds a store binary (`distribution: store`, `autoIncrement: false`). The bundle id is `com.jiyasingh.makadcontrol`, version `1.0.0`, build number `1`. After the build finishes, `eas submit -p ios` sends that archive to App Store Connect. From there, add the build to the TestFlight group in App Store Connect.

`eas build -p ios --profile preview` is the internal device build if you want a link before the store submission. `development` is a dev client for the simulator.

The iOS usage strings cover the camera, microphone, speech recognition, motion, Bluetooth, and local network. Encryption export compliance is set to exempt (`ITSAppUsesNonExemptEncryption` false).
