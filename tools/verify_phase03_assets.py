"""Verify locked artwork, exact scene restoration and genuine alpha in character variants."""
from pathlib import Path
import hashlib
import json
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1]
assets = root / 'frontend/public/assets'
out = root / 'verification/phase-03'
background = assets / 'environments/bunker/bunker-background.png'
assert background.read_bytes() == (assets / 'environments/bunker/bunker-original.png').read_bytes()
source = np.array(Image.open(background).convert('RGB'))
table = np.array(Image.open(assets / 'environments/bunker/masks/table-foreground.png').convert('RGBA'))
assert np.array_equal(table[:, :, :3][table[:, :, 3] > 0], source[table[:, :, 3] > 0])
checks = {}
for before, after in [('idle-environment.png', 'exhausted-environment.png'), ('idle-environment.png', 'restored-environment.png'), ('idle-no-flies.png', 'restored-no-flies.png')]:
    a = np.array(Image.open(out / before).convert('RGB'))
    b = np.array(Image.open(out / after).convert('RGB'))
    difference = np.abs(a.astype(int)-b.astype(int))
    assert difference.max() == 0, (before, after, difference.max(), np.count_nonzero(difference))
    checks[f'{before} vs {after}'] = {'max_channel_difference': int(difference.max()), 'changed_pixels': int(np.any(difference > 0, axis=2).sum())}
# The environment-only render includes the untouched table occlusion; it must equal source pixels.
rendered = np.array(Image.open(out / 'idle-environment.png').convert('RGB'))
assert np.array_equal(source, rendered)
transparency = {}
for name in ['ahsan', 'hamza', 'riya', 'areeba']:
    path = assets / f'characters/{name}/exhausted/base.png'
    image = Image.open(path)
    assert image.mode == 'RGBA'
    alpha = np.array(image.getchannel('A'))
    assert image.size == (1024, 1536)
    assert alpha.max() > 240 and alpha.min() == 0
    border_max = int(max(alpha[[0,-1], :].max(), alpha[:, [0,-1]].max()))
    # Generated Hamza has seven alpha=1 edge pixels, far below the sprite alphaTest=.12.
    assert border_max <= 1
    transparency[name] = {'size': list(image.size), 'fully_transparent_fraction': float(np.mean(alpha == 0)), 'border_max_alpha_out_of_255': border_max, 'rendered_transparent_borders': True}
report = {'background_sha256': hashlib.sha256(background.read_bytes()).hexdigest(), 'background_bytes_unchanged': True, 'table_uses_original_rgb': True, 'environment_render_exactly_matches_source': True, 'pixel_comparisons': checks, 'transparent_assets': transparency}
(out / 'asset-checks.json').write_text(json.dumps(report, indent=2)+'\n')
print('Phase 03 pixel checks passed: environment exactly matches original artwork in both states; restoring idle is pixel-identical; all four sprites have transparent borders.')
