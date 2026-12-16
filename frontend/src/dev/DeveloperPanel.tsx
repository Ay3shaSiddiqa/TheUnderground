import {notebookStore} from '../notebook/service'
import type {ItemId} from '../notebook/model'
import { isTreatment, treatments, type Treatment } from '../animations/medkit/treatments'
import { useEffect, useState } from 'react'
import { characterStore, useCharacterState } from '../state/characterStore'
import { exhaustionScenario } from '../mocks/exhaustionScenario'
import { characters } from '../config/characterConfig'
import type { CharacterVisualState } from '../types/character.types'
import './developerPanel.css'
import NotebookPreviewControls from '../notebook/NotebookPreviewControls'

const previews = [
  ['IDLE_SITTING', 'Normal idle sitting', () => characterStore.setVisualState('IDLE_SITTING')],
  ['DEHYDRATED_EXHAUSTED', 'Hunger, dehydration and exhaustion', () => characterStore.applyScenario(exhaustionScenario.characters)],
  ['BUG_SPRAY', 'Cockroach infestation — Bug spray', () => characterStore.startBugSpray()],
  ['ARM_WRESTLING','Friendly arm wrestling',characterStore.wrestle],
  ['PLAYING_CARDS', 'UNO card game', characterStore.pickCard],
  ['PLAYING_BOARD_GAMES', 'Ludo board game', characterStore.throwDice],
  ['RAT_CATCHER', 'Rat Catcher', () => characterStore.catchRat()],
  ['USING_MAP', 'Map Examination', () => characterStore.showMap()],
  ['USING_RADIO', 'Radio Tuning', () => characterStore.showRadio()],
] as const

export default function DeveloperPanel() {
  const [open, setOpen] = useState(new URLSearchParams(location.search).has('panel'))
  const state = useCharacterState()
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'F2' && !event.repeat) { event.preventDefault(); setOpen(value => !value) }
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [])
  const picker = <>
    {previews.map(([scene, label, select]) =>
      <button key={scene} aria-pressed={scene === state.scene} onClick={select}>{label}</button>)}
    <fieldset className="medkit-preview">
      <legend>Medkit treatment</legend>
      {(Object.keys(treatments) as Treatment[]).map(scene =>
        <button key={scene} aria-pressed={scene === state.scene} onClick={() => characterStore.treat(scene)}>
          Treat {treatments[scene]}
        </button>)}
      {open && isTreatment(state.scene) && <>
        <button onClick={() => { if (isTreatment(state.scene)) characterStore.treat(state.scene) }}>Replay treatment</button>
        <label>Loop treatment<input type="checkbox" checked={state.treatmentLoop}
          onChange={event => characterStore.loopTreatment(event.target.checked)} /></label>
      </>}
    </fieldset>
  </>
  if (!open) return null
  return <aside className="developer-panel" aria-label="Character animation developer panel">
    <div className="developer-panel-heading"><strong>Character preview</strong><button onClick={() => setOpen(false)} aria-label="Close developer panel">×</button></div>
    <small>Development only · F2 to hide</small>
    {picker}
    <button onClick={()=>location.assign('/')}>Back to live game</button>
    <button onClick={()=>{notebookStore.restart(Number(prompt('Seed','42')));setOpen(false)}}>Seeded preview</button>
    <button onClick={()=>{notebookStore.restart();for(const s of notebookStore.getSnapshot().survivors)notebookStore.condition(s.id,'alive',false);setOpen(false)}}>Memorial</button>
    <button onClick={()=>{notebookStore.restart();notebookStore.previewEnding('MILITARY_RESCUE');setOpen(false)}}>Rescue</button>
    <button onClick={()=>{for(let i=1;i<=15;i++)notebookStore.stock(i as ItemId,0)}}>Empty shelves</button>
    <button onClick={()=>{for(let i=1;i<=15;i++)notebookStore.stock(i as ItemId,2)}}>Fill shelves</button>
    <NotebookPreviewControls />
    {state.scene === 'USING_MAP' && <button onClick={() => characterStore.leaveMap()}>Return to previous scene</button>}
    {state.scene === 'PLAYING_CARDS' && <fieldset>
      <legend>UNO playback</legend>
      <button onClick={characterStore.pickCard}>Replay pickup</button>
      <label>Loop pickups<input type="checkbox" checked={state.cardLoop} onChange={event => characterStore.loopCards(event.target.checked)}/></label>
    </fieldset>}
    {state.scene === 'PLAYING_BOARD_GAMES' && <fieldset>
      <legend>Ludo playback</legend>
      <button onClick={characterStore.throwDice}>Replay throw</button>
      <label>Loop throws<input type="checkbox" checked={state.diceLoop} onChange={event => characterStore.loopDice(event.target.checked)}/></label>
    </fieldset>}
    {state.scene === 'RAT_CATCHER' && <fieldset>
      <legend>Rat catcher playback</legend>
      <button onClick={characterStore.catchRat}>Replay catch</button>
      <label>Loop catch<input type="checkbox" checked={state.ratLoop} onChange={event => characterStore.loopRat(event.target.checked)}/></label>
    </fieldset>}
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
