import type { Treatment } from '../animations/medkit/treatments'
import { useSyncExternalStore } from 'react'
import type { CharacterName, CharacterVisualState } from '../types/character.types'
import { mapExaminationScenario } from '../mocks/mapExaminationScenario'
import { bugSprayScenario } from '../mocks/bugSprayScenario'
import type { BunkerVisualState } from '../types/scene.types'
import { exhaustionScenario } from '../mocks/exhaustionScenario'
import type { MockCharacterStatus } from '../mocks/exhaustionScenario'
const idleCharacters = () => exhaustionScenario.characters.map(c => ({ ...c, visualState: 'IDLE_SITTING' as CharacterVisualState }))
let snapshot: { cardLoop: boolean; cardRevision: number; diceLoop: boolean; diceRevision: number; ratLoop: boolean; ratRevision: number; characters: MockCharacterStatus[]; paused: boolean; scene: BunkerVisualState; sprayActive: boolean; sprayLoop: boolean; sprayRevision: number; treatmentLoop: boolean; treatmentRevision: number } = { cardLoop: true, cardRevision: 0, diceLoop: true, diceRevision: 0, ratLoop: true, ratRevision: 0, characters: idleCharacters(), paused: false, scene: 'IDLE_SITTING', sprayActive: false, sprayLoop: true, sprayRevision: 0, treatmentLoop: true, treatmentRevision: 0 }
let beforeMap: typeof snapshot | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(listener => listener())
/** Mutable playback time is intentionally outside React's render state. */
export const exhaustionPlayback = { seconds: 0 }
export const characterStore = {
  getSnapshot: () => snapshot,
  subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener) } },
  setVisualState(visualState: CharacterVisualState, id?: CharacterName) {
    snapshot = { ...snapshot, scene: visualState, sprayActive: false, characters: snapshot.characters.map(c => !id || c.id === id ? { ...c, visualState } : c) }
    emit()
  },
  /** This is also the boundary for a future service to supply authoritative visual states. */
  applyScenario(characters: readonly MockCharacterStatus[]) {
    exhaustionPlayback.seconds = 0
    snapshot = { ...snapshot, scene: 'DEHYDRATED_EXHAUSTED', sprayActive: false, paused: false, characters: characters.map(c => ({ ...c })) }; emit()
  },
  treat(scene: Treatment) {
    snapshot = { ...snapshot, scene, paused: false, sprayActive: false, treatmentRevision: snapshot.treatmentRevision + 1 }
    emit()
  },
  loopTreatment(treatmentLoop: boolean) {
    snapshot = { ...snapshot, treatmentLoop }
    emit()
  },
  wrestle() {
    snapshot = { ...snapshot, scene: 'ARM_WRESTLING', paused: false, sprayActive: false }
    emit()
  },
  pickCard() {
    snapshot = { ...snapshot, scene: 'PLAYING_CARDS', paused: false, sprayActive: false, cardRevision: snapshot.cardRevision + 1 }
    emit()
  },
  loopCards(cardLoop: boolean) {
    snapshot = { ...snapshot, cardLoop }
    emit()
  },
  throwDice() {
    snapshot = { ...snapshot, scene: 'PLAYING_BOARD_GAMES', paused: false, sprayActive: false, diceRevision: snapshot.diceRevision + 1 }
    emit()
  },
  loopDice(diceLoop: boolean) {
    snapshot = { ...snapshot, diceLoop }
    emit()
  },
  catchRat() {
    snapshot = { ...snapshot, scene: 'RAT_CATCHER', paused: false, sprayActive: false, ratRevision: snapshot.ratRevision + 1 }
    emit()
  },
  loopRat(ratLoop: boolean) {
    snapshot = { ...snapshot, ratLoop }
    emit()
  },
  showRadio() {
    snapshot = { ...snapshot, scene: 'USING_RADIO', paused: false, sprayActive: false }
    emit()
  },
  showMap() {
    if(snapshot.scene !== 'USING_MAP') beforeMap = snapshot
    snapshot = { ...snapshot, scene: mapExaminationScenario.visualState, sprayActive: false }; emit()
  },
  leaveMap() {
    if(beforeMap) { snapshot = beforeMap; beforeMap = null; emit() }
  },
  startBugSpray(loop: boolean = bugSprayScenario.animation.loop) {
    snapshot = { ...snapshot, scene: bugSprayScenario.visualState, paused: false, sprayActive: true, sprayLoop: loop, sprayRevision: snapshot.sprayRevision+1 }; emit()
  },
  stopSpraying() { snapshot = { ...snapshot, sprayActive: false }; emit() },
  setSprayLoop(sprayLoop: boolean) { snapshot = { ...snapshot, sprayLoop }; emit() },
  finishBugSpray() { if(snapshot.scene === 'BUG_SPRAY') characterStore.reset() },
  replay() { exhaustionPlayback.seconds = 0; emit() },
  pause(paused: boolean) { snapshot = { ...snapshot, paused }; emit() },
  reset() { exhaustionPlayback.seconds = 0; snapshot = { ...snapshot, scene: 'IDLE_SITTING', sprayActive: false, characters: idleCharacters(), paused: false }; emit() },
}
export const useCharacterState = () => useSyncExternalStore(characterStore.subscribe, characterStore.getSnapshot)
