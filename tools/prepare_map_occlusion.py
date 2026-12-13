"""Partition the existing exact-pixel table mask; never repaint or change source furniture."""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
root=Path(__file__).resolve().parents[1]
folder=root/'frontend/public/assets/environments/bunker'
source=Image.open(folder/'bunker-background.png').convert('RGBA')
original=np.array(Image.open(folder/'masks/table-foreground.png').getchannel('A'))>0

def polygon(points):
 m=Image.new('L',source.size);ImageDraw.Draw(m).polygon(points,fill=255);return np.array(m)>0
surface=original & polygon([(377,677),(444,622),(1100,625),(1185,680),(377,680)])
edge=original & ~surface & polygon([(377,679),(1185,679),(1185,720),(377,720)])
left=original & ~surface & ~edge & polygon([(427,711),(477,713),(479,862),(473,885),(421,885),(423,862)])
right=original & ~surface & ~edge & polygon([(1084,711),(1133,711),(1138,859),(1150,884),(1094,885),(1085,862)])
supports=original & ~surface & ~edge & ~left & ~right
masks={'surface':surface,'front-edge':edge,'left-leg':left,'right-leg':right,'supports':supports}
assert np.array_equal(np.stack(list(masks.values())).sum(0),original.astype(int))
for name,mask in masks.items():
 im=source.copy();im.putalpha(Image.fromarray((mask*255).astype('uint8')))
 im.save(folder/f'masks/map-table-{name}.png')
print('Partitioned exact original table pixels into five disjoint occlusion layers.')
