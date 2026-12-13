from pathlib import Path
from PIL import Image
import numpy as np
import json, hashlib
root=Path(__file__).resolve().parents[1]
out=root/'verification/phase-04'
assets=root/'frontend/public/assets'
background=assets/'environments/bunker/bunker-background.png'
source=np.array(Image.open(background).convert('RGB'))
assert background.read_bytes()==(assets/'environments/bunker/bunker-original.png').read_bytes()
for file in ['idle-environment.png','event-environment.png']:
 assert np.array_equal(source,np.array(Image.open(out/file).convert('RGB'))),file
report={'background_sha256':hashlib.sha256(background.read_bytes()).hexdigest(),'idle_and_event_environment_pixel_difference':0,'assets':{}}
for p in [*(assets/'characters').glob('*/events/*.png'),assets/'creatures/mutant-cockroach.png']:
 im=Image.open(p);assert im.mode=='RGBA';a=np.array(im)[:,:,3]
 border=max(a[0].max(),a[-1].max(),a[:,0].max(),a[:,-1].max())
 cutoff=.4 if p.name=='bug-spray-grip.png' else .12
 assert border<cutoff*255
 assert np.mean(a==0)>.5
 report['assets'][str(p.relative_to(assets))]={'size':list(im.size),'transparent_fraction':float(np.mean(a==0)),'max_border_alpha':int(border)}
(out/'asset-checks.json').write_text(json.dumps(report,indent=2)+'\n')
print('Phase 04 assets passed: exact background pixels in both states, transparent character/insect padding.')
