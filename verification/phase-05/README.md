# Map examination

Start the development server with `npm run dev`. Open **F2 → Map Examination**. **Return to previous scene** restores the prior preview, including exhaustion or bug spray.

The `USING_MAP` state draws [one transparent interaction layer](../../frontend/public/assets/items/map-examination.png) at the native 1670 × 941 resolution. The existing camera, bunker and two fly sprites remain live. Individual survivor visibility will require separate variants or layers.

## Artwork

The [compositor](../../tools/map-art/compose.mjs) places four full seated drawings from the [side](../../tools/map-art/sides.png) and [rear](../../tools/map-art/seated.png) sheets. Each pose uses a single uniform scale. The table outline and leg cutouts expose the original furniture. The [route](../../tools/map-art/route.png) and hands render above it. The [generation prompts](../../tools/map-art/prompts.md) describe the source art.

Run `node tools/map-art/compose.mjs` to rebuild the PNG with Chrome. To inspect one complete pose before furniture masking, run `node tools/map-art/compose.mjs riya /tmp/riya.png` or substitute areeba, hamza or ahsan.

## Verification

With the development server on localhost port 5173, run these commands from the project root.

```sh
npm run build
npm test
node tools/verify_phase05.mjs
python3 tools/verify_phase05_assets.py
```

The browser checks cover the static layer, fly movement, state restoration and four viewport sizes. The pixel checks compare the exposed bunker and restored idle scene, and inspect the alpha channel. Review [the rendered scene](map-examination.png) for seating, hand contact and occlusion.
