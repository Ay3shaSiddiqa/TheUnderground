export interface ImageDimensions { width: number; height: number }
/** Top-left image origin; u grows right, v grows down. */
export interface ImageAnchor { u: number; v: number }
export type WorldPosition = [x: number, y: number, z: number]

export type BunkerVisualState = 'IDLE_SITTING' | 'DEHYDRATED_EXHAUSTED' | 'BUG_SPRAY' | 'USING_MAP' | 'USING_RADIO'
