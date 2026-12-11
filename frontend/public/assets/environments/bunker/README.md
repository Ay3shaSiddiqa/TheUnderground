# Bunker environment assets

All assets preserve the original 1670 × 941 canvas and aspect ratio.

- `bunker-original.png`: unchanged, byte-for-byte source copy.
- `bunker-background-exact.svg`: unmodified original PNG bytes embedded as Base64. No resampling or recompression.
- `bunker-background.svg`: 308,903 genuine SVG contour paths across 29 named regions. No raster textures, scripts, animations, external resources or network dependencies.

## Construction and reference analysis

The reference uses a frontal camera, asymmetric curved enclosure and perspective floor seams. The table spans approximately x=377–1186, y=622–885. Front stool seats are centered near (327,706) and (1248,709); rear seats near (652,603) and (914,603). The cabinet occupies x=1118–1528, y=298–724; the vent x=750–933, y=165–341; the pipes x=306–1355, y=82–250. Lamps remain at the top center and both arch sides. These coordinates partition the reference without moving its content.

Principal sampled colors include outline browns #180d09 and #40271e; wall browns #744c3c and #82513a; rust #975e43 and #b26334; amber #c87038 and #f09640. The full-resolution tracing uses 8-bit color precision, zero speckle removal and spline contours. Lighting, shading, damage, grain and outlines are derived directly from the source pixels. A dark brown vector underpaint sits beneath the regions. Reducing the tracing layer difference from 2 to 1 improved SSIM from 0.933114 to 0.934042.

Stable groups cover the floor, rear wall, arches, wall panels, hazard stripes, wall damage, pipes, vent frame, fan blades/grille/hub/rust, cabinet body/shelves/cobwebs/doors, shadows, all four individual stools, table legs/supports/top/metal plates, and three lamps. Transforms retain source coordinates.

## Verification and limitations

Chrome rendered both SVGs at 1670 × 941, device scale 1. Artifacts are in `verification/bunker/` at the project root:

- `side-by-side.png`: original left, vector right.
- `overlay-50.png`: equal blend of original and vector.
- `difference-5x.png`: absolute RGB difference amplified five times.
- `vector-render.png`, `exact-render.png`, and `metrics.json`.

The exact fallback rendered with **zero pixel difference**, SSIM **1.0**. Its embedded PNG bytes also match the preserved original. The editable vector measured RGB SSIM **0.934042**, mean absolute channel error **2.8603 / 255**, and RMSE **7.7926 / 255**. These numbers describe the tested Chrome render.

Inspection of the render, overlay and difference visualization confirms preserved composition and placement. The vector is not pixel-perfect: subpixel outlines, lamp highlights, thin webs/grille wires, scratches and fine grain differ. Fine segmentation seams remain, particularly around floor shadows and stools. The approximately 41.4 MB SVG is expensive to parse and edit. Lighting is baked into contours rather than isolated adjustable gradients.

This is a detailed color-contour reconstruction, not a manually modeled material/geometry asset. Semantic partitions are approximate and can include neighboring background pixels. The grille/blades and cobwebs are not completely disentangled. Hidden surfaces behind objects are unavailable in the reference and have not been invented. Independent animation will require silhouette cleanup, separation of inherited background pixels, and hidden-surface work. No animation is implemented. Use the exact fallback for guaranteed source appearance.

## Loading and reproduction

For a future Vite app rooted at `frontend`, load `/assets/environments/bunker/bunker-background.svg` or `/assets/environments/bunker/bunker-background-exact.svg` as a proportional static image. No React interface has been added. For Three.js / React Three Fiber, use texture rendering; converting the contours into geometry is not equivalent to browser SVG rendering.

Rebuild with `vtracer==1.0.0` and Pillow: run `python tools/reconstruct_bunker.py`. The script uses the preserved project original once available.

Verify with Pillow, NumPy and SciPy: run `python tools/verify_bunker.py`. It uses installed macOS Google Chrome with isolated temporary profiles. Validation checks XML, canvas size, unique IDs, absence of scripts/event handlers/external references, absence of raster images in the vector, and exact embedded PNG byte identity.
