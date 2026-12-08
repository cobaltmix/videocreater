# Flagged assets (need owner decision)

Each failed review 3 times. Approve manually (`npm run art -- review <id> approve`), change the request, or fix the generator.

- **prop/skin__b** — 1 attempts failed. Last reason: review: item 7: not centred and no longer matches variant a. Removing the snowflake left the block at x 2-24 of the 0-36 viewBox (a spans x 2-34), so the art sits about 5 units left of centre with an empty right third, and an a-to-b swap visibly shrinks and shifts the skin. Fix in props.mjs CUSTOM skin_bumpy: restore the block width to 32 (rect x=2 width=32, divider M2,18 L34,18), put the hairs, goosebump bumps and muscle wedges at x of about 8/16/24 as in a, and keep the right wedge at least 1 unit inside the block edge (it now touches the outline at x=24). [deterministic provider: fix the generator, then `npm run art -- reset prop/skin__b`]. Preview: `assets/library/preview/prop__skin__b.png`
