"""Extract only original furniture pixels with a deterministic silhouette mask."""
from pathlib import Path
from PIL import Image, ImageDraw
root=Path(__file__).resolve().parents[1]
assets=root/'frontend/public/assets/environments/bunker'
im=Image.open(assets/'bunker-background.png').convert('RGBA')
mask=Image.new('L',im.size); d=ImageDraw.Draw(mask)
# Coordinates are in the unchanged 1670 x 941 source; no resizing or repainting.
for polygon in [
 [(377,677),(444,622),(1100,625),(1185,680),(1185,707),(1154,719),(397,716),(377,709)],
 [(427,711),(477,713),(479,862),(473,885),(421,885),(423,862)],
 [(1084,711),(1133,711),(1138,859),(1150,884),(1094,885),(1085,862)],
 [(479,713),(586,713),(492,813),(527,800),(530,813),(479,837)],
 [(961,713),(990,713),(1093,794),(1095,837),(1037,814),(1035,802),(1057,803)],
]: d.polygon(polygon,fill=255)
im.putalpha(mask)
(assets/'masks').mkdir(exist_ok=True)
im.save(assets/'masks/table-foreground.png')
