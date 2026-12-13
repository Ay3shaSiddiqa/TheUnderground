import type {CharacterName} from '../../types/character.types'
import type {ImageDimensions,ImageAnchor} from '../../types/scene.types'
import {imageToWorld} from '../../scenes/bunker/bunkerAnchors'
import {mapSceneConfig} from './mapSceneConfig'
import {poseVertex} from './mapPoseGeometry'
/** Native-pixel world positions shared by debugging and localized contact shadows. */
export function mapAnatomicalPoint(name:CharacterName,point:ImageAnchor,dimensions:ImageDimensions,lower=false):[number,number,number]{
 const c=mapSceneConfig[name],rear=lower&&!!c.upper,height=(rear?c.height:c.upper?.height??c.height)*dimensions.height,width=height*2/3
 const origin=imageToWorld(rear?c.seat:c.upper??c.seat,dimensions,0)
 const mirror=rear&&name==='areeba'?-1:1
 if(rear||!c.upper){origin[0]+=mirror*(.5-c.hip.u)*width;origin[1]+=(c.hip.v-.5)*height}
 const [x,y]=rear?[(point.u-.5)*width,(.5-point.v)*height]:poseVertex(name,point.u,point.v,width,height)
 return [origin[0]+mirror*x,origin[1]+y,0]
}
