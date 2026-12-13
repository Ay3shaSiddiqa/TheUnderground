from pathlib import Path
from PIL import Image
import numpy as np
import json,hashlib
root=Path(__file__).resolve().parents[1]
out=root/'verification/phase-05';assets=root/'frontend/public/assets'
bg=assets/'environments/bunker/bunker-background.png'
source=np.array(Image.open(bg).convert('RGB'))
assert bg.read_bytes()==(assets/'environments/bunker/bunker-original.png').read_bytes()
for name in ['map-environment.png','idle-environment.png']:
 assert np.array_equal(source,np.array(Image.open(out/name).convert('RGB'))),name
assert np.array_equal(np.array(Image.open(out/'idle-no-flies.png')),np.array(Image.open(out/'restored-idle-no-flies.png')))
report={'background_sha256':hashlib.sha256(bg.read_bytes()).hexdigest(),'environment_channel_difference':0,'restored_idle_channel_difference':0,'assets':{}}
p=assets/'items/map-examination.png'
im=Image.open(p);assert im.mode=='RGBA';a=np.array(im)[:,:,3]
border=int(max(a[0].max(),a[-1].max(),a[:,0].max(),a[:,-1].max()))
assert border<=1 and np.mean(a==0)>.5
report['assets'][str(p.relative_to(assets))]={'dimensions':list(im.size),'fully_transparent_fraction':float(np.mean(a==0)),'max_border_alpha':border}
assert a.shape==source.shape[:2]
# Exposed walls, table apron and front supports must stay clear.
assert not a[:345].any()
assert not a[701:710,380:1180].any()
assert not a[735:850,440:460].any()
assert not a[735:850,1100:1125].any()
# All four poses and the route must be present.
for x,y in [(415,485),(680,470),(875,465),(1115,468),(760,660)]:
 assert a[y,x]>240, (x,y)
(out/'asset-checks.json').write_text(json.dumps(report,indent=2)+'\n')
print('Phase 05 pixel checks passed: exact environment preservation, exact idle restoration and transparent character/map borders.')
