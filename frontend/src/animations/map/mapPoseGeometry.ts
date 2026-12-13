import type {CharacterName} from '../../types/character.types'
/** Final pose artwork is anatomically repaired; no runtime vertex deformation or stretching. */
export function poseVertex(_name:CharacterName,u:number,v:number,width:number,height:number):[number,number]{
 return [(u-.5)*width,(.5-v)*height]
}
