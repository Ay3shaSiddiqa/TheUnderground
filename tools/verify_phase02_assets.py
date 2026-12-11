"""Check original bytes, foreground furniture RGB, transparency, and unchanged scene regions."""
from pathlib import Path
import hashlib, json
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]
assets=root/'frontend/public/assets'
out=root/'verification/phase-02'
source=assets/'environments/bunker/bunker-background.png'
assert source.read_bytes()==(assets/'environments/bunker/bunker-original.png').read_bytes()
a=np.array(Image.open(source).convert('RGB'))
mask=np.array(Image.open(assets/'environments/bunker/masks/table-foreground.png').convert('RGBA'))
assert np.array_equal(mask[:,:,:3][mask[:,:,3]>0],a[mask[:,:,3]>0])
transparency={}
for file in [*(assets/'characters').glob('character-*/idle-sitting.png'),assets/'creatures/fly.png']:
    im=Image.open(file)
    assert im.mode=='RGBA'
    alpha=np.array(im.getchannel('A'))
    assert alpha.min()==0 and alpha.max()>240
    assert np.all(alpha[[0,-1],:]<.12*255) and np.all(alpha[:,[0,-1]]<.12*255)
    transparency[str(file.relative_to(assets))]={'dimensions':list(im.size),'transparent_pixel_fraction':float(np.mean(alpha==0))}
b=np.array(Image.open(out/'1670x941.png').convert('RGB'))
# These regions lie outside all character/fly sprite planes, across all waypoints.
regions={'ceiling':(0,0,1670,260),'left_wall':(0,260,200,941),'right_wall':(1370,260,1670,941),'floor_bottom':(200,910,1370,941)}
checks={}
for name,(x0,y0,x1,y1) in regions.items():
    delta=np.abs(a[y0:y1,x0:x1].astype(float)-b[y0:y1,x0:x1].astype(float))
    assert delta.max()==0,name
    checks[name]={'bounds':[x0,y0,x1,y1],'maximum_channel_error':float(delta.max())}
report={'background_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'original_bytes_unchanged':True,'table_overlay_uses_exact_original_rgb':True,'transparency':transparency,'unchanged_environment_regions':checks}
(out/'asset-checks.json').write_text(json.dumps(report,indent=2)+'\n')
print('Asset verification passed: unchanged background; exact original furniture pixels; transparent sprite borders; unchanged ceiling/wall/floor regions.')
