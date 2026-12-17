# Illustrations

Home page art. All files have a transparent background and use no scripts or external references.

## Line weight

Every stroked line uses `vector-effect="non-scaling-stroke"` and one of two screen-pixel widths, so line weight is the same in every illustration at any rendered size: **3px** for outlines, signal arcs and main shapes, **2px** for detail lines (hatching, ribs, contours, rings, braces). Wide strokes that form shapes (cables, ring bands) keep their width, with a 3px ink border around the light band. Halftone dots are zero-length round-capped strokes and still scale with the art. Dash patterns are in screen pixels too.

## Combined scenes

Used for previews; the home page stacks the depth layers instead (`docs/components/home/ParallaxArt.vue`).

- `hero.svg` - 1480x940. Radio dishes and a lattice mast on a teal hill under a halftone sun; the hill crest is horizontal at the canvas right edge.
- `setup.svg` - 1480x940. Red planet with a rocket, moon and orbit rings.
- `cta.svg` - 1440x560. Ringed planet with an orbit, rocket, satellite and stars.
- `assemble.svg` - 1040x900. Modular space station: the cache core hub with docked modules (habitat, observation dome, robotic arm berthing a pod, node sphere, dish pair, fuel and engine module, solar truss with panels and radiators, airlock with a tethered astronaut), a supply capsule closing in on a free port, a ringed planet and stars. Every form uses one light (upper left) and one halftone/hatch rule, with a 9px ink drop shadow.
- `code-deco.svg` - 1440x820. Cream wedge (continues the previous section), sparkles and a satellite.
- `promise-cache.svg`, `promise-backend.svg`, `promise-spinners.svg` - 400x300 card art: a database drum with orbiting records, plugs cabled to a hub, a sunset medallion.

## Depth layers

`<scene>-<layer>.svg`, back to front. Each keeps the scene coordinates; stacked at rest they render identical to the combined scene. Moving layers pad the canvas on every side (viewBox `-m -m W+2m H+2m`) so content drawn past the canvas edge stays whole. Parallax rates live in `docs/components/home/parallaxLayers.ts`: a layer lags the page by `rate` times the scrolled distance, so far layers (stars, sparkles) lag the most (about 10-30%), the main subject lags little or stays put, and small pieces in front of it run slightly ahead (negative rate). The hero ground is glued to the page.

- hero (m = 100): `far` (stars, constellation, moon), `sun`, `sky` (satellite, relay link), `ground` (hill, dishes, mast, signal arcs; never moves, no padding), `sparkles`.
- setup (m = 50): `rings` (with the two small orbiters), `planet`, `moon`, `rocket`, `stars`.
- cta (m = 80): `orbit`, `planet` (with its ring), `satellite`, `rocket`, `stars`.
- assemble (m = 80), back to front: `sky-far` and `sky-near` (padded by 2100 left and right, enough for a 3000px wide viewport, and 900 up and down: stars, distant mini stations and a satellite, faint orbit arcs over the whole section; they skip the station, the planet, the capsule lane and the text column, with a thin scatter along its edges), `far` (orbits, planet, stars near the station), `main` (the whole station with every docked module, one rigid layer so joints never part), `loose` (supply capsule, its speed lines and trajectory, wrench, sparkles; small rate because it moves along its docking axis), `debris` (padded by 600: bolts, washers, panel shards, a dead satellite and sparkles drifting in front, kept out of the station's and planet's sweep). On small screens the heading sits under the art, so `sky-*` and `debris` are cut above the art's bottom edge.
- code-deco (m = 80): `wedge` (never moves, no padding), `sparkles`, `satellite`.
- promise-cache (m = 50): `far` (rings, sparkles), `main` (drum with its orbit; the orbit wraps the drum so it moves as one piece).
- promise-backend (m = 50): `far` (rings, sparkles), `cables`, `plugs`, `hub`.
- promise-spinners (m = 50): `far` (sparkles), `main` (medallion and its dial).

`assemble-backdrop-far.svg` (1400x1200) and `assemble-backdrop-mid.svg` (1700x1300) - seamless star tiles repeated behind the whole assemble section at 1:1 size, so the starfield spans any viewport width; each is its own parallax plane, farther than every art layer. The section masks them: faint behind the text column, gone over the art column (whose `sky-*` stars keep clear of the station).

`hero-ground-ext.svg` - 8x940 strip continuing the hero ground as flat bands past the art's right edge (`repeat-x`), with the same non-scaling line widths as the hill so the join is seamless.

## Callouts

`callouts/callout-<kind>.svg` - 120x120 spot art for the doc callouts (tip, info, note, important, warning, danger, caution, details), shown by `docs/.vitepress/theme/styles/callouts.css`. Hand-drawn per kind, each designed on its callout's background color (see `containers.css`). Style sheet they share: 3px outlines and 2px details (set once with `<style>*{vector-effect:non-scaling-stroke}`), round caps and joins, flat front view, subject centered on about 90x90 with its base near y 104, ink + cream + the kind's accent + at most one other palette color, light from the upper left (cream highlight arc on round bodies), shade at the lower right as three 2px ink hatch lines, one sparkle and one or two dots.

Loose marks (rays, sparkles, dots) are ink on light backgrounds and cream on dark ones. Only info and details change background in dark mode: their `-dark.svg` files use cream marks and a cream rim under each silhouette (the `.rim` group) so the ink outline stays readable. The CSS switches files under `.dark` (the site toggles a class, so `prefers-color-scheme` inside the SVG would not follow it). Important sits on ink in both themes and always carries the rim.

## Tiled layers

Moving layers that are big (more than 600 canvas px) are not drawn as one image but as a grid of pieces of at most 450 canvas px (an `#svgView(viewBox(...))` fragment per piece, see `layerPieces.ts`; the browser redraws a big animated image on every frame, which saturates the GPU). Stroke widths do not depend on the size of the image: every stroke is drawn at its own width at every screen size. After changing the size or the crop of a layer, run `node docs/scripts/find-empty-pieces.ts` (needs Playwright's Chromium) to refresh `components/home/emptyPieces.json`, the list of pieces that show nothing and are not drawn. Layers that do not move (rate 0) and small layers stay one image.
