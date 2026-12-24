# The Faint Signal mark

<img src="logo/lockup.svg" alt="Faint Signal" width="420">

A balloon made of signal waves. The waves start at the basket and grow as they rise: four faint bands, one for each organisation, that together make a shape you can recognise. The same balloon floats over the town on the site.

| File | Use it for |
|---|---|
| [`lockup.svg`](logo/lockup.svg) | The full logo on a light background |
| [`lockup-on-dark.svg`](logo/lockup-on-dark.svg) | The full logo on a dark background |
| [`mark.svg`](logo/mark.svg) | The balloon alone, 48 px and taller |
| [`mark-small.svg`](logo/mark-small.svg) | The balloon under 48 px. It has three wider bands and a heavier basket |
| [`mark-ink.svg`](logo/mark-ink.svg), [`mark-cream.svg`](logo/mark-cream.svg) | One-colour printing |
| [`tile.svg`](logo/tile.svg) | Browser tabs and app icons |

- **Colours:** red `#d8412f`, ink `#17140f`, cream `#fffaf0`.
- **Lettering:** Libre Caslon Condensed, semibold, drawn as outlines. The two dots over the i's are red.
- **Space:** leave at least the width of the basket on every side.
- **Smallest size:** 16 px for the tile, 24 px tall for the lockup.

The shapes are built from circles and straight lines in [`balloon.ts`](balloon.ts). `npm run brand` draws every file again and updates both favicons.
