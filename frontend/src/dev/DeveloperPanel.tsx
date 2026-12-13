import { useEffect, useState } from 'react'
import { characterStore, useCharacterState } from '../state/characterStore'
import { exhaustionScenario } from '../mocks/exhaustionScenario'
import { characters } from '../config/characterConfig'
import type { CharacterVisualState } from '../types/character.types'
import './developerPanel.css'
export default function DeveloperPanel() {
  const [open, setOpen] = useState(false)
  const state = useCharacterState()
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'F2' && !event.repeat) { event.preventDefault(); setOpen(value => !value) }
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [])
  if (!open) return null
  return <aside className="developer-panel" aria-label="Character animation developer panel">
    <div className="developer-panel-heading"><strong>Character preview</strong><button onClick={() => setOpen(false)} aria-label="Close developer panel">×</button></div>
    <small>Development only · F2 to hide</small>
    <button onClick={() => characterStore.setVisualState('IDLE_SITTING')}>Normal idle sitting</button>
    <button onClick={() => characterStore.applyScenario(exhaustionScenario.characters)}>Hunger, dehydration and exhaustion</button>
    <button onClick={() => characterStore.startBugSpray()}>Cockroach infestation — Bug spray</button>
    <button onClick={() => characterStore.showMap()}>Map Examination</button>
    <button onClick={() => characterStore.showRadio()}>Radio Tuning</button>
    {state.scene === 'USING_MAP' && <button onClick={() => characterStore.leaveMap()}>Return to previous scene</button>}
    {state.scene === 'BUG_SPRAY'  && <fieldset><legend>Bug spray playback</legend>
      <button onClick={() => characterStore.startBugSpray(state.sprayLoop)}>Start spraying</button>
      <button onClick={() => characterStore.stopSpraying()}>Stop spraying</button>
      <button onClick={() => characterStore.startBugSpray(state.sprayLoop)}>Replay animation</button>
      <label>Loop spray<input type="checkbox" checked={state.sprayLoop} onChange={event => characterStore.setSprayLoop(event.target.checked)}/></label>
      <button onClick={() => characterStore.reset()}>Reset scene</button>
    </fieldset>}
    <fieldset><legend>Individual characters</legend>
      {characters.map(character => <label key={character.id}>{character.label}
        <select aria-label={`${character.label} visual state`} value={state.characters.find(c => c.id === character.name)?.visualState}
          onChange={event => characterStore.setVisualState(event.target.value as CharacterVisualState, character.name)}>
          <option value="IDLE_SITTING">Idle sitting</option>
          <option value="DEHYDRATED_EXHAUSTED">Exhausted</option>
        </select>
      </label>)}
    </fieldset>
    <button onClick={() => characterStore.replay()}>Replay exhaustion animation</button>
    <div className="developer-panel-playback">
      <button disabled={state.paused} onClick={() => characterStore.pause(true)}>Pause animation</button>
      <button disabled={!state.paused} onClick={() => characterStore.pause(false)}>Resume animation</button>
    </div>
    <button onClick={() => characterStore.reset()}>Reset character states</button>
    <output aria-live="polite">{state.paused ? 'Paused' : 'Playing'} · Flies continue independently</output>
  </aside>
}
