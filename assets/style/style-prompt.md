# Locked style prompt (style v1)

Every provider uses this text verbatim. The zero-cost procedural provider follows it in code; a future image-model provider would send it with `nib-reference-sheet.png` as the image reference. Change it only on owner request, and bump `styleVersion` in `style.json` when you do. Library assets record the version they were made with, and assets from an older version are regenerated on next use.

## Style
Flat-colour cartoon illustration for a YouTube explainer.
- Thick, even, near-black outlines (#141414); outline width is about 4 % of the character's head height.
- Flat fills with no gradients, no texture and no photo detail. A soft grey contact shadow is the only shading allowed.
- Minimal features. Clean geometric shapes with rounded corners.
- Objects and props: simple, recognisable, front or three-quarter view, centred, with a thick outline around the silhouette.
- Characters and props: fully transparent background, nothing cropped.
- Background plates: 16:9 full frame. Flat yellow wall (#FFD54F) unless a wall colour is given. A floor band starting at 77–92 % of the height with a black top line. The centre third is clear for the character.
- No text, letters, numbers, logos or watermarks anywhere in the image.

## Character: Nib (see nib-reference-sheet.png)
- Rounded-square head (about 190 × 200), two short ears.
- Navy (#24385B) slab haircut: flat top, dead-straight fringe at about 37 % of head height, short sides.
- Solid black vertical capsule eyes, with no white sclera. Expression variants follow the sheet.
- Coral (#F0786A) round cheek dots on both cheeks, **always visible**.
- Warm peach skin (#F2B98C). Teal tee (#2FB39A) with a small collar line, charcoal trousers (#3B3B48), black shoes.
- Tube-shaped arms and legs with round hands. About 2.8 heads tall.
- Never: white eye sclera, a bald head, stick limbs, or a missing cheek dot.

## Negative list
gradient, 3D render, photo, realistic skin, text, watermark, signature, extra fingers, extra limbs, cropped head, busy background, thin lines, sketchy lines.
