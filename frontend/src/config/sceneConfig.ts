export const sceneConfig = {
  backgroundUrl: '/assets/environments/bunker/bunker-background.png',
  letterboxColor: '#171411',
  cameraZ: 100,
  near: 0.1,
  far: 1000,
  // Character rigs and the two stepped flies animate without per-frame React state updates.
  frameLoop: 'always' as const,
}
