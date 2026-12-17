export const bugSprayScenario = {
  eventId: 'COCKROACH_INFESTATION', visualState: 'BUG_SPRAY', selectedItem: 'BUG_SPRAY',
  participants: { ahsan: 'USING_BUG_SPRAY', ayesha: 'SCARED', bakar: 'BORED', kiran: 'UNIMPRESSED' },
  creature: { type: 'MUTANT_COCKROACH', visible: true },
  animation: { type: 'BUG_SPRAY_EFFECT', active: true, loop: true },
} as const
