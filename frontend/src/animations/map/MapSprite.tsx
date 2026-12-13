import {useMemo,useEffect} from 'react'
import {PlaneGeometry} from 'three'
import type {Texture} from 'three'
/** Preserve the paper design; lift just its right corner into the gripping fingers. */
export function MapSprite({texture,width,height}:{texture:Texture;width:number;height:number}){
 const geometry=useMemo(()=>{
  const g=new PlaneGeometry(width,height,32,12),p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++){
   const u=uv.getX(i),v=1-uv.getY(i)
   const corner=Math.max(0,(u-.78)/.22)*Math.max(0,1-(v-.36)/.42)
   p.setXY(i,p.getX(i)+corner*width*.075,p.getY(i)+corner*height*.04)
  }
  return g
 },[width,height])
 useEffect(()=>()=>geometry.dispose(),[geometry])
 return <mesh geometry={geometry} renderOrder={30}><meshBasicMaterial map={texture} transparent alphaTest={.12} depthWrite={false} toneMapped={false}/></mesh>
}
