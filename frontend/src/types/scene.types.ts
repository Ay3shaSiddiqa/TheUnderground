export interface ImageDimensions { width: number; height: number }
/** Top-left image origin; u grows right, v grows down. */
export interface ImageAnchor { u: number; v: number }
export type WorldPosition = [x: number, y: number, z: number]

export type BunkerVisualState = import('../animations/medkit/treatments').Treatment | 'IDLE_SITTING' | 'DEHYDRATED_EXHAUSTED' | 'BUG_SPRAY' | 'USING_MAP' | 'USING_RADIO' | 'RAT_CATCHER' | 'PLAYING_BOARD_GAMES' | 'PLAYING_CARDS' | 'ARM_WRESTLING'
