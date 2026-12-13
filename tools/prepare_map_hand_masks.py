"""Anatomical skin/ink selection from original source pixels; no repainting, positional crops or blur.
The user explicitly requested segmentation/transparency masks for localized hand overlaps.
All resulting images retain the original full canvas and pixel coordinates.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
root=Path(__file__).resolve().parents[1]
folder=root/'frontend/public/assets/characters'
specs={
 'riya':('map-contact-repaired.png',[
 [( .47,.40),(.76,.46),(.91,.56),(.89,.60),(.72,.59),(.47,.50)],
 [(.34,.46),(.43,.45),(.62,.50),(.63,.55),(.43,.55),(.34,.51)]],
 [[(.635,.465),(.716,.49),(.697,.535),(.622,.51)]]),
 'areeba':('examining-map.png',[
 [(.29,.45),(.40,.45),(.44,.535),(.44,.553),(.25,.553),(.25,.53),(.30,.51)],
 [(.68,.44),(.78,.44),(.90,.53),(.90,.55),(.69,.55)]],[]),
 'hamza':('map-contact.png',[
 [(.025,.55),(.22,.55),(.39,.58),(.43,.575),(.49,.61),(.43,.65),(.025,.65)],
 [(.31,.44),(.44,.43),(.64,.57),(.64,.64),(.58,.65),(.44,.60)]],[]),
 'ahsan':('map-contact.png',[
 [(0,.42),(.15,.41),(.29,.35),(.33,.40),(.19,.48),(.13,.53),(.015,.53),(0,.50)],
 [(.32,.49),(.52,.47),(.60,.45),(.72,.44),(.74,.49),(.58,.545),(.32,.545)]],
 [[(.535,.465),(.609,.477),(.603,.527),(.533,.535)]]),
}
for name,(filename,polygons,bridges) in specs.items():
 source=Image.open(folder/name/'events'/filename).convert('RGBA')
 a=np.array(source);h,w=a.shape[:2]
 roi=Image.new('L',(w,h));d=ImageDraw.Draw(roi)
 for points in polygons:d.polygon([(u*w,v*h)for u,v in points],fill=255)
 r,g,b=a[:,:,0].astype(int),a[:,:,1].astype(int),a[:,:,2].astype(int)
 # Skin core; the nearby black ink is restored with a four-source-pixel dilation.
 core=(r>145)&(g>85)&(r-g>20)&(g-b>14)&(a[:,:,3]>30)&(np.array(roi)>0)
 ink=Image.fromarray((core*255).astype('uint8')).filter(ImageFilter.MaxFilter(9))
 m=np.array(ink)>0
 if bridges:
  bridge=Image.new('L',(w,h));bd=ImageDraw.Draw(bridge)
  for points in bridges:bd.polygon([(u*w,v*h)for u,v in points],fill=255)
  m|=np.array(bridge)>0
 result=a.copy();result[:,:,3]=np.where(m,a[:,:,3],0)
 Image.fromarray(result).save(folder/name/'events/map-hands.png')
 print(name,'hand pixels',int(np.count_nonzero(result[:,:,3])))
