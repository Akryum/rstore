/** One depth layer of a layered illustration (see docs/public/illustrations/README.md). */
export interface IllustrationLayer {
  /** Public path of the layer SVG. */
  src: string
  /** Padding (canvas px) the layer SVG adds around the scene canvas on every side (0: the file is not padded). */
  margin: number
  /** Top and bottom padding when it differs from `margin` (which then only applies left and right). */
  marginY?: number
  /**
   * Parallax factor: the share of the scroll the layer lags behind the page.
   * 0 is glued to the page, positive lags (far away: drifts down while you scroll down),
   * negative runs ahead of the page (close to the viewer).
   */
  rate: number
  /** Part of the file that is drawn, see {@link LayerCrop} (the whole file when omitted). */
  crop?: LayerCrop
}

/**
 * Horizontal part of a layer file that is worth drawing: canvas px kept to the left and to the
 * right of the scene canvas. A layer can be padded far past what any viewport shows; the rest is
 * never drawn (vertically the whole padding is kept).
 */
export interface LayerCrop {
  left: number
  right: number
}

/** A layered illustration: scene canvas size and its layers, back to front. */
export interface Illustration {
  width: number
  height: number
  layers: IllustrationLayer[]
}

/**
 * Builds an illustration from `[name, rate, padding]` entries; layer files are
 * `<art>-<name>.svg` and are padded by `margin` px on every side, unless `padding` is false
 * (no padding), a number (that padding instead, for layers that spread past the art) or
 * `[x, y]` (left and right padding, top and bottom padding).
 *
 * Depth rule for every illustration: the farther a layer, the more it lags behind the page
 * (stars most, then rings and orbits with their planet, then the main subject), and small
 * pieces in front of the subject run ahead of the page. A layer never runs ahead of a layer
 * drawn in front of it.
 */
function illustration(art: string, width: number, height: number, margin: number, layers: [string, number, (boolean | number | [number, number])?, LayerCrop?][]): Illustration {
  return {
    width,
    height,
    layers: layers.map(([name, rate, padding = true, crop]) => ({
      src: `/illustrations/${art}-${name}.svg`,
      ...Array.isArray(padding)
        ? { margin: padding[0], marginY: padding[1] }
        : { margin: typeof padding === 'number' ? padding : padding ? margin : 0 },
      rate,
      ...crop && { crop },
    })),
  }
}

/**
 * Hero (offset measured from the page top). The ground (hill, dishes, mast, signal arcs) is
 * glued to the page: its right edge joins the CSS ground strip. The sky lags behind it, the
 * stars the most, so the sun sinks behind the hill as the page scrolls.
 */
export const heroArt = illustration('hero', 1480, 940, 100, [
  ['far', 0.3],
  ['sun', 0.22],
  ['sky', 0.1],
  ['ground', 0, false],
  ['sparkles', 0.1],
])

/** Setup section: stars far away, planet with its rings and orbiters, moon and rocket in front. */
export const setupArt = illustration('setup', 1480, 940, 50, [
  ['stars', 0.16],
  ['rings', 0.05],
  ['planet', 0.05],
  ['moon', -0.04],
  ['rocket', -0.12],
])

/**
 * Part of the assemble sky layers that is drawn. The art column reaches the right edge of the viewport, and
 * the text column is at most 1040 canvas px wide whatever the viewport (the art scales with it), so
 * the sky only shows up to 1100 canvas px to the left of the art, and a little to its right on narrow screens.
 */
const assembleSkyCrop: LayerCrop = { left: 1150, right: 300 }

/**
 * Assemble section: a modular space station (cache core hub with its docked modules) in one
 * rigid layer so the modules stay connected, stars and a ringed planet behind it, and a supply
 * capsule closing in on a free port in front of it. The two sky layers spread 2100 canvas px
 * past the art sideways (enough for a 3000px wide viewport) and 900 up and down, to fill the
 * whole section with stars (the section clips them).
 */
export const assembleArt = illustration('assemble', 1040, 900, 80, [
  ['sky-far', 0.2, [2100, 900], assembleSkyCrop],
  ['sky-near', 0.15, [2100, 900], assembleSkyCrop],
  ['far', 0.12],
  ['main', 0],
  // the capsule approaches its port along the scroll axis: a small rate keeps it clear of the port
  ['loose', -0.05],
  // bits drifting in front of everything, kept out of the station's and planet's sweep
  ['debris', -0.12, 600],
])

/** One repeating star tile laid behind a whole section. */
export interface BackdropLayer {
  /** Public path of the tile SVG. */
  src: string
  /** Tile size in CSS px (the tile is drawn 1:1, so stars keep their size at any width). */
  width: number
  height: number
  /** Parallax factor, see {@link IllustrationLayer.rate}. */
  rate: number
}

/**
 * Assemble section backdrop: two repeating star tiles filling the whole section at any width,
 * farther (slower) than every layer of the art. Different tile sizes keep the repeats apart.
 */
export const assembleBackdrop: BackdropLayer[] = [
  { src: '/illustrations/assemble-backdrop-far.svg', width: 1400, height: 1200, rate: 0.3 },
  { src: '/illustrations/assemble-backdrop-mid.svg', width: 1700, height: 1300, rate: 0.24 },
]

/** Closing call to action, same depth order as the setup art. */
export const ctaArt = illustration('cta', 1440, 560, 80, [
  ['stars', 0.14],
  ['orbit', 0.06],
  ['planet', 0.06],
  ['satellite', -0.06],
  ['rocket', -0.12],
])

/** Code section decoration; the wedge continues the previous section and stays put. */
export const codeDecoArt = illustration('code-deco', 1440, 820, 80, [
  ['wedge', 0, false],
  ['sparkles', 0.1],
  ['satellite', -0.1],
])

/** Promise cards, clipped by the card edge. */
export const promiseArts = {
  cache: illustration('promise-cache', 400, 300, 50, [
    ['far', 0.1],
    // the orbit passes behind and in front of the drum, so it must move with it
    ['main', 0],
  ]),
  // cable ends hide under the plugs and hub, so cables, plugs and hub stay within 20px of each other
  backend: illustration('promise-backend', 400, 300, 50, [
    ['far', 0.1],
    ['cables', -0.015],
    ['plugs', -0.03],
    ['hub', 0],
  ]),
  spinners: illustration('promise-spinners', 400, 300, 50, [
    ['far', 0.1],
    ['main', 0],
  ]),
}

/** Every layered illustration by name, for the script that keeps the layer files in sync with their pieces. */
export const illustrations = {
  hero: heroArt,
  setup: setupArt,
  assemble: assembleArt,
  cta: ctaArt,
  codeDeco: codeDecoArt,
  ...promiseArts,
}
