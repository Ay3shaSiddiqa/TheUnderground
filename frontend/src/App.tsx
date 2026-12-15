import { GameCanvas } from './components/canvas/GameCanvas'
import SurvivalNotebook from './notebook/SurvivalNotebook'
import GameOver from './GameOver'
import { notebookStore } from './notebook/service'
import { lazy, Suspense, useSyncExternalStore } from 'react'
const DeveloperPanel = import.meta.env.DEV ? lazy(() => import('./dev/DeveloperPanel')) : null
function allDead() {
  const { survivors } = notebookStore.getSnapshot()
  return survivors.length > 0 && survivors.every(s => !s.alive)
}

export default function App() {
  if (useSyncExternalStore(notebookStore.subscribe, allDead)) return <GameOver />
  return <><GameCanvas /><SurvivalNotebook /><div id="layer-80-react-ui" aria-hidden="true" />
    {DeveloperPanel && <Suspense fallback={null}><DeveloperPanel /></Suspense>}
  </>
}
