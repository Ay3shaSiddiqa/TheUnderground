import type { Cast } from '../../scenes/bunker/useBunkerCast'
import { useEffect, useMemo } from 'react'
import { channels, useClip } from '../playback'
import { CanvasTexture, LinearFilter, SRGBColorSpace } from 'three'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import { CharacterSprite } from '../../components/characters/CharacterSprite'
import { treatments, type Treatment } from './treatments'

type Point = [number,number]
type Pose = {
  seat: Point; scale: number; shin: Point; angle: number; radius: number
  wrist: Point; grip: string; guide: string; pivot: Point
}
// Marker coordinates in each transparent illustration, measured before uniform placement.
const poses: Record<Treatment,Pose> = {
  MEDKIT_AHSAN: {
    seat:[522,404],scale:.76,shin:[375,380],angle:.44,radius:35,wrist:[274,384],
    grip:'M272 366 L319 354 L344 365 L343 380 L327 410 L272 405 Z',
    guide:'M290 329 L323 314 L351 330 L348 350 L331 359 L304 359 L290 355 Z',pivot:[294,344]
  },
  MEDKIT_AYESHA: {
    seat:[514,408],scale:.755,shin:[343,405],angle:.54,radius:38,wrist:[234,404],
    grip:'M232 389 L271 371 L296 380 L308 399 L303 406 L287 429 L232 427 Z',
    guide:'M296 317 L319 316 L345 342 L320 386 L301 383 L292 354 Z',pivot:[303,330]
  },
  MEDKIT_BAKAR: {
    seat:[521,401],scale:.78,shin:[362,406],angle:.46,radius:37,wrist:[248,403],
    grip:'M246 386 L289 366 L314 378 L329 401 L308 428 L249 425 Z',
    guide:'M306 330 L325 321 L355 343 L334 385 L305 379 L300 350 Z',pivot:[315,338]
  },
  MEDKIT_KIRAN: {
    seat:[515,393],scale:.755,shin:[368,396],angle:.47,radius:35,wrist:[260,394],
    grip:'M258 375 L308 368 L336 377 L326 416 L258 417 Z',
    guide:'M283 345 L321 327 L346 340 L346 366 L321 371 L285 370 Z',pivot:[289,355]
  }
}

// Grip, feed, press and return. The guide hand follows a little later.
const wrap=channels('Bandage wrap',4.8,{
  feed:[[0,0],[.34,0],[1.92,.94],[2.38,1],[2.76,1],[4.56,0],[4.8,0]],
  flex:[[0,0],[.3,-.04],[1.14,.12],[2.12,.025],[2.6,-.016],[3.68,-.104],[4.8,0]],
  guide:[[0,0],[.55,.026],[1.66,-.072],[2.47,.046],[3.11,.012],[3.97,.065],[4.8,0]],
  tension:[[0,0],[1.9,0],[2.38,1],[2.93,0],[4.8,0]],
})

// Follow the patient's silhouette through the overlapping hands and feet.
// These paths use the unmirrored source pixels of each treatment sheet.
const patientOutline: Record<Treatment,string> = {
  MEDKIT_AHSAN:'M332 0 H656 V592 H224 L231 529 L298 473 L337 397 L346 363 L354 315 L383 269 L378 195 L339 145 Z',
  MEDKIT_KIRAN:'M347 0 H656 V607 H240 L245 540 L295 474 L327 414 L347 364 L358 316 L371 262 L356 180 Z',
  MEDKIT_BAKAR:'M338 0 H656 V607 H239 L239 535 L268 514 L289 498 L307 465 L326 410 L342 371 L353 347 L357 314 L354 278 L348 212 Z',
  MEDKIT_AYESHA:'M302 0 H656 V592 H194 L194 551 L202 545 L214 535 L241 513 L238 505 L247 489 L254 487 L256 476 L268 476 L301 416 L334 366 L347 344 L345 317 L353 299 L311 242 Z',
}

function makeWrap(pose:Pose, solo:Path2D | undefined, image:HTMLImageElement, gauze:HTMLImageElement, roll:HTMLImageElement) {
  const canvas = document.createElement('canvas')
  canvas.width=image.naturalWidth
  canvas.height=image.naturalHeight
  const ctx=canvas.getContext('2d')!
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  texture.generateMipmaps=false
  texture.minFilter=LinearFilter
  const grip=new Path2D(pose.grip), guide=new Path2D(pose.guide)
  const {shin:[cx,cy], radius:r, angle, wrist:[wx,wy],pivot:[px,py]}=pose
  // Rotate each painted hand about its own wrist, keeping the forearm fixed.
  function turnHand(path:Path2D,x:number,y:number,rotation:number) {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(rotation)
    ctx.translate(-x,-y)
    ctx.clip(path)
    ctx.drawImage(image,0,0)
    ctx.restore()
  }
  // Leave the wrist underneath the rotating palm to avoid a transparent seam.
  function clearHand(path:Path2D,x:number,y:number) {
    ctx.save()
    ctx.clip(path)
    ctx.beginPath()
    ctx.rect(0,0,canvas.width,canvas.height)
    ctx.moveTo(x+22,y)
    ctx.arc(x,y,22,0,2*Math.PI)
    ctx.clip('evenodd')
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.restore()
  }
  function draw(reach:number,flex:number,guideTurn:number,tension:number) {
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.save()
    if (solo) ctx.clip(solo)
    ctx.drawImage(image,0,0)
    ctx.restore()
    if (!solo) {
      clearHand(grip,wx,wy)
      clearHand(guide,px,py)
    }
    ctx.save()
    if (solo) ctx.clip(solo)
    ctx.translate(cx,cy)
    ctx.rotate(angle)
    const end=Math.acos(1-2*reach)
    for(let i=0;i<80;i++){
      const a=i*Math.PI/80, b=Math.min(end,(i+1)*Math.PI/80)
      if(a>=end) break
      const x=-r*Math.cos(a), next=-r*Math.cos(b)
      const y=5*Math.sin(a)+6-12*a/Math.PI-2*tension*Math.sin(a)
      ctx.drawImage(gauze,i*gauze.width/80,0,gauze.width/80,gauze.height,x,y-11,next-x+.65,22)
      ctx.fillStyle='rgba(69,35,17,'+(.29*(1-Math.sin(a)))+')'
      ctx.fillRect(x,y-11,next-x+.5,22)
    }
    ctx.restore()
    if (solo) {
      texture.needsUpdate=true
      return
    }
    turnHand(guide,px,py,guideTurn)
    turnHand(grip,wx,wy,flex)

    // Feed the gauze from the fingers. Only the cloth crosses the shin.
    ctx.save()
    ctx.translate(wx,wy)
    ctx.rotate(flex)
    ctx.translate(cx-wx,cy-wy)
    ctx.rotate(angle)
    ctx.translate(-r-7,6)
    ctx.rotate(-reach*3.2-.18*tension)
    const size=30-2*reach
    ctx.shadowColor='#2a150d'
    ctx.shadowBlur=2
    ctx.shadowOffsetY=1
    ctx.drawImage(roll,-size/2,-size*.42,size,size*.84)
    ctx.restore()
    texture.needsUpdate=true
  }
  draw(0,0,0,0)
  return {texture,draw}
}

export function BandageWrappingAnimation({cast,scene,loop}:{cast:Cast;scene:Treatment;loop:boolean}) {
  const pose=poses[scene]
  const helper = scene === 'MEDKIT_AHSAN' || scene === 'MEDKIT_KIRAN' ? 'ayesha' : 'ahsan'
  const assisted = cast.has(helper)
  const pair=useArtworkTexture('/assets/medkit/'+treatments[scene].toLowerCase()+'.png')
  const roll=useArtworkTexture('/assets/medkit/roll.png')
  const gauze=useArtworkTexture('/assets/medkit/gauze.png')
  const rig=useMemo(()=>makeWrap(pose,assisted ? undefined : new Path2D(patientOutline[scene]),pair.image,gauze.image,roll.image),[pose,scene,assisted,pair,gauze,roll])
  useEffect(()=>()=>rig.texture.dispose(),[rig])
  useClip(wrap,{loop,sample:({feed,flex,guide,tension})=>rig.draw(feed,flex,guide,tension)})
  // Register the seated hip to the right stool, facing out into the aisle.
  const [hipX,hipY]=pose.seat
  const width=pair.image.width*pose.scale,height=pair.image.height*pose.scale
  const x=1248+hipX*pose.scale, y=706-hipY*pose.scale
  const floor = scene==='MEDKIT_KIRAN'? 564 : scene==='MEDKIT_BAKAR'? 570 : 563
  // The mirrored treatment artwork contains both the patient and the helper.
  const characterAt = (u:number) => !assisted || u > .52 ? treatments[scene].toLowerCase() : helper
  return <group userData={{characterAt}} name={scene} position={[x-width/2,-y-height/2,1.5]} scale={[-1,1,1]}>
    <mesh position={[-width*.1,height/2-floor*pose.scale,-.2]} scale={[width*.41,10,1]} renderOrder={14}>
      <circleGeometry args={[1,48]}/><meshBasicMaterial color="#24120d" transparent opacity={.36} depthWrite={false} toneMapped={false}/>
    </mesh>
    <CharacterSprite texture={rig.texture} width={width} height={height} renderOrder={15}/>
  </group>
}
