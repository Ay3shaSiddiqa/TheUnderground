import {useEffect,useMemo} from 'react'
import {BufferGeometry,Float32BufferAttribute,ShapeUtils,Vector2,DoubleSide} from 'three'
import type {Texture} from 'three'
export type UVPoint=readonly [number,number]
/** Contour cutout. Subdivision preserves the same localized pose mapping as the dense base mesh. */
export function ArtworkSection({texture,width,height,polygon,order,deform}:{texture:Texture;width:number;height:number;polygon:readonly UVPoint[];order:number;deform?:(u:number,v:number)=>[number,number]}){
 const geometry=useMemo(()=>{
  const faces=ShapeUtils.triangulateShape(polygon.map(([u,v])=>new Vector2(u,v)),[])
  const positions:number[]=[],uvs:number[]=[]
  const divisions=deform?20:1
  const append=(a:UVPoint,b:UVPoint,c:UVPoint,i:number,j:number)=>{
   const u=a[0]+(b[0]-a[0])*i/divisions+(c[0]-a[0])*j/divisions
   const v=a[1]+(b[1]-a[1])*i/divisions+(c[1]-a[1])*j/divisions
   const [x,y]=deform?deform(u,v):[(u-.5)*width,(.5-v)*height]
   positions.push(x,y,0);uvs.push(u,1-v)
  }
  for(const [ai,bi,ci]of faces){const a=polygon[ai],b=polygon[bi],c=polygon[ci]
   for(let i=0;i<divisions;i++)for(let j=0;j<divisions-i;j++){
    for(const [di,dj]of [[0,0],[1,0],[0,1]])append(a,b,c,i+di,j+dj)
    if(j<divisions-i-1)for(const [di,dj]of [[1,0],[1,1],[0,1]])append(a,b,c,i+di,j+dj)
   }
  }
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(positions,3));g.setAttribute('uv',new Float32BufferAttribute(uvs,2));return g
 },[width,height,polygon,deform])
 useEffect(()=>()=>geometry.dispose(),[geometry])
 return <mesh geometry={geometry} renderOrder={order}><meshBasicMaterial map={texture} transparent alphaTest={.12} depthWrite={false} toneMapped={false} side={DoubleSide}/></mesh>
}
