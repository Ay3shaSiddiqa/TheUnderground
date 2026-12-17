import { useState } from 'react'
import { allPreviewEvents, ITEM_NAMES, SURVIVOR_IDS, nameFor, type ItemId, type SurvivorId } from './model'
import { notebookStore, useNotebook } from './service'
export default function NotebookPreviewControls() {
  const n = useNotebook()
  const [selectedSurvivor, setSelectedSurvivor] = useState<SurvivorId>('ahsan')
  return (
    <fieldset className="notebook-preview">
      <legend>Survival register · mock preview</legend>
      <div className="nb-dev-row">
        <button onClick={() => notebookStore.open()}>Open register</button>
        <button onClick={() => notebookStore.close()}>Close</button>
      </div>
      <label>
        Survival day
        <input
          type="number"
          min="1"
          max="30"
          value={n.day}
          onChange={(e) => notebookStore.previewDay(Number(e.target.value))}
        />
      </label>
      <label>
        Page
        <select value={n.section} onChange={(e) => notebookStore.section(e.target.value as typeof n.section)}>
          <option value="diary">Diary</option>
          <option value="rations">Rations</option>
          <option value="expedition">Expedition</option>
          <option value="events">Events</option>
        </select>
      </label>
      <div className="nb-dev-row">
        <button onClick={() => notebookStore.previewDiaryLong()}>Long diary</button>
        <button onClick={() => notebookStore.previewSupplyDelta()}>Supply changes</button>
      </div>
      <div className="nb-dev-row">
        <button onClick={() => notebookStore.previewRationScenario('hungry')}>Hungry survivors</button>
        <button onClick={() => notebookStore.previewRationScenario('limited')}>Limited supplies</button>
        <button onClick={() => notebookStore.previewRationScenario('injured')}>Injured survivor</button>
      </div>
      <div className="nb-dev-row">
        <button onClick={() => notebookStore.previewExpeditionStep(0)}>Prepare expedition</button>
        <button onClick={() => notebookStore.previewExpeditionStep(1)}>Choose explorer</button>
        <button onClick={() => notebookStore.previewExpeditionStep(2)}>Choose equipment</button>
      </div>
      <label>
        Event fixture
        <select
          value={n.events.length === 1 ? n.events[0].id : ''}
          onChange={(e) => notebookStore.previewEvent(e.target.value)}
        >
          <option value="">Choose an event</option>
          {allPreviewEvents.map((e) => (
            <option key={e.id} value={e.id}>
              {e.id.replace('event-', '#')} · {e.title}
            </option>
          ))}
        </select>
      </label>
      <div className="nb-dev-row">
        <button onClick={() => notebookStore.previewMultiple()}>Multiple events</button>
        <button onClick={() => notebookStore.previewReturn()}>Expedition return</button>
      </div>
      <label>
        Food{' '}
        <input
          type="number"
          min="0"
          max="30"
          value={n.inventory[1]}
          onChange={(e) => notebookStore.stock(1, Number(e.target.value))}
        />
      </label>
      <label>
        Water{' '}
        <input
          type="number"
          min="0"
          max="30"
          value={n.inventory[2]}
          onChange={(e) => notebookStore.stock(2, Number(e.target.value))}
        />
      </label>
      <label>
        Medkits{' '}
        <input
          type="number"
          min="0"
          max="30"
          value={n.inventory[3]}
          onChange={(e) => notebookStore.stock(3, Number(e.target.value))}
        />
      </label>
      <label>
        Equipment
        <select
          onChange={(e) => {
            const id = Number(e.target.value) as ItemId
            notebookStore.stock(id, n.inventory[id] ? 0 : 1)
          }}
          value=""
        >
          <option value="">Toggle owned item</option>
          {ITEM_NAMES.slice(4).map((name, i) => (
            <option value={i + 4} key={name}>
              {name} ({n.inventory[(i + 4) as ItemId]})
            </option>
          ))}
        </select>
      </label>
      <label>
        Survivor
        <select value={selectedSurvivor} onChange={(e) => setSelectedSurvivor(e.target.value as SurvivorId)}>
          {SURVIVOR_IDS.map((id) => (
            <option key={id} value={id}>
              {nameFor(id)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Morale
        <input
          type="range"
          min="0"
          max="100"
          value={n.survivors.find((s) => s.id === selectedSurvivor)?.morale}
          onChange={(e) => notebookStore.previewMorale(selectedSurvivor, +e.target.value)}
        />
      </label>
      <div className="nb-dev-row">
        <button onClick={() => notebookStore.previewSevere(selectedSurvivor, 'food')}>Starving</button>
        <button onClick={() => notebookStore.previewSevere(selectedSurvivor, 'water')}>Dehydrated</button>
      </div>
      {(['tired', 'injured', 'sick', 'hungry', 'dehydrated', 'exhausted', 'away', 'alive'] as const).map(
        (condition) => (
          <label key={condition}>
            {condition}
            <input
              type="checkbox"
              checked={!!n.survivors.find((s) => s.id === selectedSurvivor)?.[condition]}
              onChange={(e) => notebookStore.condition(selectedSurvivor, condition, e.target.checked)}
            />
          </label>
        ),
      )}
      <label>
        Trip pending
        <input
          type="checkbox"
          checked={n.expedition.pending}
          onChange={(e) => notebookStore.expeditionPending(e.target.checked)}
        />
      </label>
      <div className="nb-dev-row">
        <button onClick={() => notebookStore.previewEnding('MILITARY_RESCUE')}>Rescue ending</button>
        <button onClick={() => notebookStore.previewEnding('NEIGHBOUR_RESCUE')}>Neighbour</button>
        <button onClick={() => notebookStore.previewEnding('FORGOTTEN')}>Forgotten ending</button>
      </div>
    </fieldset>
  )
}
