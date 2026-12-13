import type { ImageAnchor } from '../../types/scene.types'
// Measured on the native 1670×941 artwork. These are contact planes, not seat side faces.
const point=(x:number,y:number):ImageAnchor=>({u:x/1670,v:y/941})
export const mapSeats={
  frontLeft:{contact:point(327,697),seatBounds:[263/1670,681/941,393/1670,734/941],floor:point(333,866)},
  rearLeft:{contact:point(652,594),seatBounds:[591/1670,582/941,715/1670,623/941],floor:point(653,792)},
  rearRight:{contact:point(914,594),seatBounds:[852/1670,582/941,977/1670,623/941],floor:point(916,792)},
  frontRight:{contact:point(1248,701),seatBounds:[1184/1670,686/941,1313/1670,737/941],floor:point(1177,870)},
} as const
export const mapTableContacts={backLeft:point(444,625),backRight:point(1100,627),frontLeft:point(379,679),frontRight:point(1182,680)}
export const mapTableParts=['supports','left-leg','right-leg','surface','front-edge'] as const
