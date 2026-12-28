import { GameProvider } from '@/components/game/game-provider'
import { GameHeader } from '@/components/game/game-header'
import { CaseFilesSidebar } from '@/components/game/case-files-sidebar'
import { MurderBoard } from '@/components/game/murder-board'
import { InterrogationPanel } from '@/components/game/interrogation-panel'
import { SuspectsSidebar } from '@/components/game/suspects-sidebar'
import { EvidenceDialog } from '@/components/game/evidence-dialog'
import { IntroOverlay } from '@/components/game/intro-overlay'
import { CharacterDossier } from '@/components/game/character-dossier'
import { AlibiBoard } from '@/components/game/alibi-board'
import { CaseNotebook } from '@/components/game/case-notebook'
import { DiscoveryToast } from '@/components/game/discovery-toast'
import { InspectorBriefing } from '@/components/game/inspector-briefing'
import { HintModal } from '@/components/game/hint-modal'
import { TitleScreen } from '@/components/game/title-screen'
import { LaunchSplash } from '@/components/game/launch-splash'
import { HelpModal } from '@/components/game/help-modal'
import { EndCreditsOverlay } from '@/components/game/end-credits-overlay'

export default function Page() {
  return (
    <GameProvider>
      <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
        <GameHeader />
        <main className="grid flex-1 grid-cols-1 lg:min-h-0 lg:grid-cols-[300px_minmax(0,1fr)_320px]">
          <div className="order-2 lg:order-none lg:min-h-0 lg:overflow-hidden [&>aside]:h-full">
            <CaseFilesSidebar />
          </div>
          <div className="relative order-1 flex min-h-0 flex-col lg:order-none">
            <MurderBoard />
            <InterrogationPanel />
          </div>
          <div className="order-3 lg:min-h-0 lg:overflow-hidden [&>aside]:h-full">
            <SuspectsSidebar />
          </div>
        </main>
      </div>
      <EvidenceDialog />
      <CharacterDossier />
      <AlibiBoard />
      <CaseNotebook />
      <HintModal />
      <DiscoveryToast />
      <TitleScreen />
      <LaunchSplash />
      <IntroOverlay />
      <InspectorBriefing />
      <HelpModal />
      <EndCreditsOverlay />
    </GameProvider>
  )
}
