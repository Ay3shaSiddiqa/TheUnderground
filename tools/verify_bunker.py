"""Render in installed Chrome, validate SVGs, and measure native-size fidelity.
Dependencies: Pillow, numpy, scipy. Uses an isolated temporary Chrome profile.
"""
from pathlib import Path
import base64, hashlib, json, subprocess, tempfile
import xml.etree.ElementTree as ET
import numpy as np
from scipy.ndimage import uniform_filter
from PIL import Image, ImageChops, ImageEnhance
ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'frontend/public/assets/environments/bunker'
OUT=ROOT/'verification/bunker'
NS={'s':'http://www.w3.org/2000/svg'}

def ssim(a,b):
    # Standard Wang SSIM, uniform 7x7 windows, sample covariance, RGB average.
    a=a.astype(float); b=b.astype(float)
    ma=uniform_filter(a,size=(7,7,1)); mb=uniform_filter(b,size=(7,7,1))
    va=(uniform_filter(a*a,size=(7,7,1))-ma*ma)*49/48
    vb=(uniform_filter(b*b,size=(7,7,1))-mb*mb)*49/48
    cov=(uniform_filter(a*b,size=(7,7,1))-ma*mb)*49/48
    score=((2*ma*mb+6.5025)*(2*cov+58.5225))/((ma*ma+mb*mb+6.5025)*(va+vb+58.5225))
    return float(score[3:-3,3:-3].mean())

def verify():
    OUT.mkdir(parents=True,exist_ok=True)
    report={}
    original=Image.open(ASSETS/'bunker-original.png').convert('RGB')
    a=np.array(original)
    for kind,file in [('vector','bunker-background.svg'),('exact','bunker-background-exact.svg')]:
        root=ET.parse(ASSETS/file).getroot()
        assert root.attrib['viewBox']=='0 0 1670 941'
        ids=[e.attrib['id'] for e in root.iter() if 'id' in e.attrib]
        assert len(ids)==len(set(ids))
        assert not root.findall('.//s:script',NS)
        images=root.findall('.//s:image',NS)
        if kind=='vector': assert not images
        else: assert base64.b64decode(images[0].attrib['href'].split(',')[1])==(ASSETS/'bunker-original.png').read_bytes()
        for e in root.iter():
            for attr,value in e.attrib.items():
                assert not attr.startswith('on')
                if attr.endswith('href'): assert value.startswith(('data:','#'))
        with tempfile.TemporaryDirectory() as profile:
            subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','--headless','--no-sandbox','--disable-gpu','--hide-scrollbars','--force-device-scale-factor=1',f'--user-data-dir={profile}',f'--screenshot={OUT}/{kind}-render.png','--window-size=1670,941',(ASSETS/file).as_uri()],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        rendered=Image.open(OUT/f'{kind}-render.png').convert('RGB')
        assert rendered.size==original.size
        b=np.array(rendered); delta=np.abs(a.astype(float)-b.astype(float))
        report[kind]={'ssim_rgb_7x7':ssim(a,b),'mean_absolute_channel_error_0_255':float(delta.mean()),'root_mean_squared_channel_error':float(np.sqrt((delta**2).mean())),'maximum_channel_error':int(delta.max()),'identical_pixel_fraction':float(np.all(a==b,axis=2).mean()),'paths':len(root.findall('.//s:path',NS)),'bytes':(ASSETS/file).stat().st_size,'group_ids':ids}
        if kind=='vector':
            Image.blend(original,rendered,.5).save(OUT/'overlay-50.png')
            diff=ImageChops.difference(original,rendered)
            ImageEnhance.Brightness(diff).enhance(5).save(OUT/'difference-5x.png')
            side=Image.new('RGB',(3340,941)); side.paste(original,(0,0));side.paste(rendered,(1670,0));side.save(OUT/'side-by-side.png')
    report['reference_sha256']=hashlib.sha256((ASSETS/'bunker-original.png').read_bytes()).hexdigest()
    report['method']='Chrome native 1670x941 screenshot, device scale 1; SSIM uniform 7x7, sample covariance, RGB mean, data range 255, three-pixel border excluded.'
    (OUT/'metrics.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({k:{x:y for x,y in v.items() if x!='group_ids'} if isinstance(v,dict) else v for k,v in report.items()},indent=2))
if __name__=='__main__': verify()
