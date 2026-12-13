import type {CharacterName} from '../../types/character.types'
import type {ImageAnchor} from '../../types/scene.types'
import type {UVPoint} from './ArtworkSection'
import {mapSeats} from './mapFurniture'
export interface MapPose {
  seat:ImageAnchor; hip:ImageAnchor; height:number; front:boolean
  upper?:{u:number;v:number;height:number;stopV:number;contour?:readonly UVPoint[]}
  seatedAsset?:string
  hands:readonly (readonly UVPoint[])[]
  feet:readonly ImageAnchor[]
  finger?:ImageAnchor
}
export const mapSceneConfig:Record<CharacterName,MapPose>={
 riya:{seat:mapSeats.frontLeft.contact,hip:{u:.18,v:.63},height:.50,front:true,
   hands:[[[.48,.40],[.76,.46],[.91,.56],[.87,.60],[.71,.59],[.48,.49]],[[.34,.46],[.43,.45],[.62,.50],[.63,.55],[.43,.55],[.34,.51]]],
   feet:[{u:.455,v:.989},{u:.63,v:.976}],finger:{u:.852,v:.573}},
 areeba:{seat:mapSeats.rearLeft.contact,hip:{u:.73,v:.64},height:.56,front:false,
   upper:{u:.395,v:.660,height:.50,stopV:.60},seatedAsset:'/assets/characters/character-4/idle-sitting.png',
   hands:[[[.265,.507],[.31,.49],[.39,.505],[.44,.54],[.40,.55],[.26,.55]],[[.70,.49],[.76,.49],[.88,.53],[.88,.548],[.70,.548]]],
   feet:[{u:.43,v:.9844},{u:.59,v:.961}]},
 hamza:{seat:mapSeats.rearRight.contact,hip:{u:.52,v:.62},height:.53,front:false,
   upper:{u:.5473,v:.610,height:.50,stopV:.72,contour:[[0,0],[1,0],[1,.50],[.93,.515],[.83,.515],[.70,.54],[.64,.56],[.64,.61],[.60,.645],[.50,.646],[.44,.61],[.40,.638],[.30,.645],[.04,.64],[.025,.59],[.05,.54],[0,.54]]},seatedAsset:'/assets/characters/character-2/idle-sitting.png',
   hands:[[[.04,.565],[.19,.556],[.32,.59],[.43,.577],[.58,.60],[.64,.586],[.65,.64],[.58,.65],[.50,.62],[.43,.645],[.21,.645],[.035,.64]]],
   feet:[{u:.4375,v:.9883},{u:.6557,v:.9831}]},
 ahsan:{seat:mapSeats.frontRight.contact,hip:{u:.84,v:.64},height:.50,front:true,
   hands:[[[0,.42],[.14,.42],[.29,.35],[.32,.40],[.18,.48],[.12,.52],[.035,.523],[0,.50]],[[.33,.50],[.48,.48],[.54,.48],[.58,.44],[.72,.43],[.73,.49],[.57,.54],[.33,.54]]],
   feet:[{u:.269,v:.9889},{u:.5384,v:.9928}],finger:{u:.052,v:.510}},
}
export const mapPlacement={u:.46,v:.69,width:.30,height:.10}
export const mapAssets={
 riya:'/assets/characters/riya/events/map-contact-repaired.png',
 areeba:'/assets/characters/areeba/events/examining-map.png',
 hamza:'/assets/characters/hamza/events/map-contact.png',
 ahsan:'/assets/characters/ahsan/events/map-contact.png',map:'/assets/items/unfolded-map.png',
}
