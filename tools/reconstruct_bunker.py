"""Rebuild the static, reference-derived vector asset. No raster in editable SVG.
Dependencies: vtracer, Pillow. Run from the repository root.
"""
from pathlib import Path
import base64, hashlib, json, shutil, tempfile
import xml.etree.ElementTree as ET
from PIL import Image, ImageDraw
import vtracer

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'frontend/public/assets/environments/bunker'
SOURCE = OUT / 'bunker-original.png'
NS = 'http://www.w3.org/2000/svg'
ET.register_namespace('', NS)
W,H = 1670,941

def build():
    OUT.mkdir(parents=True, exist_ok=True)
    if not SOURCE.exists():
        shutil.copyfile('/Users/mac/Documents/60-Seconds/Background.png', SOURCE)
    original = Image.open(SOURCE).convert('RGB')
    assert original.size == (W,H)
    labels = Image.new('I', (W,H), 0)
    draw = ImageDraw.Draw(labels)
    regions = [('rear-wall', 'bunker-background')]
    def region(name, parent, points=None, ellipse=None, lines=None, width=1):
        n = len(regions); regions.append((name,parent))
        if points: draw.polygon(points, fill=n)
        if ellipse: draw.ellipse(ellipse, fill=n)
        if lines: draw.line(lines, fill=n, width=width, joint='curve')
        return n
    region('floor','bunker-background', [(0,744),(214,681),(1123,672),(1519,712),(1670,746),(1670,941),(0,941)])
    region('structural-arches','bunker-background', [(0,0),(730,0),(570,44),(423,119),(310,220),(232,355),(196,508),(191,620),(215,704),(109,723),(0,746)])
    region('wall-panels','bunker-background', [(943,0),(1670,0),(1670,749),(1523,711),(1516,530),(1473,364),(1396,221),(1283,118),(1123,43)])
    region('hazard-stripes','bunker-background', [(193,502),(1127,502),(1127,555),(188,555)])
    region('wall-damage','bunker-background', [(242,342),(286,345),(307,357),(342,345),(390,301),(407,289),(415,247),(421,242),(417,294),(395,309),(348,365),(300,370),(273,359),(240,360)])
    region('ceiling-pipes','bunker-background', [(306,218),(325,199),(350,174),(386,147),(410,131),(505,132),(556,95),(578,89),(603,82),(623,87),(1024,87),(1061,88),(1089,92),(1114,105),(1131,126),(1144,152),(1142,190),(1157,199),(1330,199),(1355,220),(1344,248),(1152,250),(1120,241),(1097,216),(1091,183),(1093,155),(1081,138),(647,141),(620,145),(593,137),(580,142),(541,171),(519,182),(421,184),(398,195),(378,223),(347,241),(320,249)])
    region('ventilation-frame','ventilation-unit', [(751,168),(925,165),(933,338),(750,341)])
    region('ventilation-rust','ventilation-unit', [(752,341),(925,339),(924,363),(917,364),(915,467),(908,470),(903,369),(891,360),(880,398),(873,397),(871,362),(851,366),(847,389),(839,385),(833,357),(816,355),(813,389),(806,390),(799,352),(779,350),(778,397),(766,391)])
    region('fan-blades','ventilation-unit', ellipse=(765,179,916,327))
    grille = region('fan-grille','ventilation-unit')
    # Reference grille is a square wire mesh clipped inside the circular housing.
    mesh = Image.new('L',(W,H)); md=ImageDraw.Draw(mesh)
    for x in range(778,911,12): md.line([(x,184),(x,321)],fill=255,width=2)
    for y in range(190,322,12): md.line([(771,y),(912,y)],fill=255,width=2)
    circle=Image.new('L',(W,H)); ImageDraw.Draw(circle).ellipse((773,185,911,322),fill=255)
    import PIL.ImageChops
    labels.paste(grille, mask=PIL.ImageChops.multiply(mesh,circle))
    hub = region('fan-hub','ventilation-unit', ellipse=(817,230,864,277))
    region('cabinet-body','storage-cabinet', [(1192,307),(1448,304),(1461,336),(1453,712),(1198,714),(1180,678),(1193,335)])
    region('cabinet-shelves','storage-cabinet', [(1204,427),(1437,429),(1438,443),(1204,443)])
    draw.polygon([(1204,535),(1438,538),(1438,552),(1204,548)],fill=len(regions)-1)
    region('cabinet-cobwebs','storage-cabinet', [(1260,325),(1438,327),(1436,427),(1409,430),(1398,401),(1356,367)])
    draw.polygon([(1205,443),(1276,444),(1246,465),(1205,524)],fill=len(regions)-1)
    draw.polygon([(1437,550),(1438,684),(1350,683),(1390,637),(1410,599)],fill=len(regions)-1)
    region('cabinet-left-door','storage-cabinet', [(1118,301),(1131,298),(1208,327),(1207,689),(1183,708),(1121,669)])
    region('cabinet-right-door','storage-cabinet', [(1436,327),(1519,300),(1527,304),(1528,719),(1514,724),(1436,692)])
    region('object-shadows','bunker-background',[(372,800),(1120,796),(1220,856),(1136,886),(424,889),(349,866)])
    def stool(name, parent, x,y,scale):
        def pts(seq): return [(x+a*scale,y+b*scale) for a,b in seq]
        region(name,parent,pts([(-49,12),(-58,142),(-43,148),(-18,24),(-10,160),(4,166),(14,28),(43,149),(58,145),(31,15)]))
        draw.polygon(pts([(-37,99),(34,113),(39,124),(-38,111)]),fill=len(regions)-1)
        draw.polygon(pts([(-35,116),(36,99),(40,111),(-36,129)]),fill=len(regions)-1)
        draw.ellipse((x-66*scale,y-25*scale,x+66*scale,y+28*scale),fill=len(regions)-1)
    stool('stool-rear-left','rear-stools',652,603,.96)
    stool('stool-rear-right','rear-stools',914,603,.96)
    region('table-legs','wooden-table', [(431,700),(476,701),(479,863),(474,885),(421,885),(423,861)])
    draw.polygon([(1086,702),(1131,704),(1138,859),(1150,884),(1094,885),(1084,861)],fill=len(regions)-1)
    region('table-supports','wooden-table', [(475,710),(587,712),(492,814),(525,800),(530,814),(479,838)])
    draw.polygon([(962,710),(990,709),(1093,793),(1095,838),(1038,816),(1035,803),(1058,802)],fill=len(regions)-1)
    region('tabletop','wooden-table',[(377,676),(444,622),(1100,625),(1185,679),(1186,708),(1153,719),(397,716),(376,709)])
    region('table-metal-plates','wooden-table',[(427,673),(487,672),(488,731),(428,734)])
    draw.polygon([(1074,672),(1131,673),(1140,733),(1089,732)],fill=len(regions)-1)
    stool('stool-front-left','front-stools',327,706,1.17)
    stool('stool-front-right','front-stools',1248,709,1.18)
    region('lamp-left','lighting-fixtures', [(131,158),(228,210),(210,262),(192,273),(93,230),(89,217),(117,163)])
    region('lamp-right','lighting-fixtures', [(1441,214),(1539,158),(1552,164),(1581,221),(1572,234),(1476,274),(1462,262)])
    region('lamp-center','lighting-fixtures', [(821,0),(859,0),(858,26),(878,39),(889,49),(906,65),(898,76),(885,80),(881,112),(871,130),(854,139),(832,140),(812,131),(800,111),(796,78),(774,71),(771,60),(790,40),(815,26)])
    root=ET.Element(f'{{{NS}}}svg',width=str(W),height=str(H),viewBox=f'0 0 {W} {H}',preserveAspectRatio='xMidYMid meet')
    ET.SubElement(root,f'{{{NS}}}title').text='The Underground — reference-derived static vector environment'
    ET.SubElement(root,f'{{{NS}}}desc').text='Full-resolution color contour tracing partitioned into semantic regions. All artwork is vector paths; no embedded raster. See README for editability limitations.'
    ET.SubElement(root,f'{{{NS}}}rect',id='ambient-underpaint',width=str(W),height=str(H),fill='#51392d')
    scene=ET.SubElement(root,f'{{{NS}}}g',id='bunker-background')
    parents={'bunker-background':scene}
    with tempfile.TemporaryDirectory() as tmp:
        for n,(name,parent) in enumerate(regions):
            if parent not in parents: parents[parent]=ET.SubElement(scene,f'{{{NS}}}g',id=parent)
            group=ET.SubElement(parents[parent],f'{{{NS}}}g',id=name)
            mask=labels.convert('L').point([255 if value==n else 0 for value in range(256)])
            box=mask.getbbox()
            if not box: continue
            layer=original.convert('RGBA'); layer.putalpha(mask); layer=layer.crop(box)
            png=Path(tmp)/f'{n}.png'; svg=Path(tmp)/f'{n}.svg'; layer.save(png)
            vtracer.convert_file(str(png),str(svg),vtracer.Config(hierarchical='stacked',mode='spline',filter_speckle=0,color_precision=8,layer_difference=1,corner_threshold=60,length_threshold=1.0,max_iterations=10,splice_threshold=45,path_precision=3))
            group.set('transform',f'translate({box[0]} {box[1]})')
            traced=ET.parse(svg).getroot()
            for child in traced:
                if child.tag.endswith('path'): group.append(child)
            print(f'{name}: {len(group)} paths',flush=True)
    ET.ElementTree(root).write(OUT/'bunker-background.svg',encoding='utf-8',xml_declaration=True)
    exact=ET.Element(f'{{{NS}}}svg',width=str(W),height=str(H),viewBox=f'0 0 {W} {H}',preserveAspectRatio='xMidYMid meet')
    ET.SubElement(exact,f'{{{NS}}}image',width=str(W),height=str(H),href='data:image/png;base64,'+base64.b64encode(SOURCE.read_bytes()).decode())
    ET.ElementTree(exact).write(OUT/'bunker-background-exact.svg',encoding='utf-8',xml_declaration=True)
    print('Done',flush=True)

if __name__=='__main__': build()
