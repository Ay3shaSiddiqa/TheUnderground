import { GameCanvas } from './components/canvas/GameCanvas'
import { lazy, Suspense } from 'react'
const DeveloperPanel = import.meta.env.DEV ? lazy(() => import('./dev/DeveloperPanel')) : null
export default function App() {
  return <><GameCanvas /><div id="layer-80-react-ui" aria-hidden="true" />
    {DeveloperPanel && <Suspense fallback={null}><DeveloperPanel /></Suspense>}
  </>
}
