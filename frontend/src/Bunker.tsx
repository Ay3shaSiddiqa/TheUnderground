import { GameCanvas } from './components/canvas/GameCanvas'
import SurvivalNotebook from './notebook/SurvivalNotebook'
import { useEffect } from 'react'
import { useCampaign, preview } from './notebook/runtime'
import { characterStore } from './state/characterStore'
export default function Bunker() {
  const paused = useCampaign().data?.paused
  useEffect(() => {
    if (!preview) characterStore.pause(!!paused)
  }, [paused])
  return (
    <>
      <GameCanvas />
      <SurvivalNotebook />
    </>
  )
}
