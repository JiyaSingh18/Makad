import Header from './components/Header.tsx'
import EyesPanel from './components/EyesPanel.tsx'
import DrivePanel from './components/DrivePanel.tsx'
import StatusPanel from './components/StatusPanel.tsx'
import VoicePanel from './components/VoicePanel.tsx'
import HeadPanel from './components/HeadPanel.tsx'
import ConnectDialog from './components/ConnectDialog.tsx'
import { useKeys } from './hooks/useKeys.ts'
import { useRobot } from './hooks/useRobot.ts'

export default function App() {
  useKeys()
  const snap = useRobot()
  return (
    <div className="app">
      <Header />
      {snap.wsError ? (
        <div className="banner" role="status">
          {snap.wsError}
        </div>
      ) : null}
      <main className="cockpit">
        <EyesPanel />
        <DrivePanel />
        <StatusPanel />
        <VoicePanel />
        <HeadPanel />
      </main>
      <ConnectDialog />
    </div>
  )
}
