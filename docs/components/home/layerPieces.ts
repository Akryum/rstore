import type { Illustration, IllustrationLayer } from './parallaxLayers'
import emptyPieces from './emptyPieces.json' with { type: 'json' }

/**
 * Largest piece of a moving layer, in canvas px.
 *
 * The browser redraws an animated SVG image on every frame while it moves, at a cost that grows
 * with its box: a layer of ~1300px takes most of a GPU's time on its own, while the same pixels in
 * pieces of a third of that size are drawn at a fraction of the cost (and pieces away from the
 * viewport cost nothing). So a moving layer is drawn as a grid of images that each show a part of
 * the file, through an SVG view box.
 */
export const PIECE_SIZE = 450

/** Pixels shared by neighbouring pieces, so no seam shows where a drawing crosses two of them. */
export const PIECE_OVERLAP = 2

/** Layers whose file is at most this size in both directions stay one image: they are cheap to move. */
const WHOLE_LAYER_MAX = 600

/** Where the pieces of a layer are, in canvas px (the view box of its file uses the same units). */
export interface PieceGrid {
  /** Top left corner of the drawn part of the file. */
  x: number
  y: number
  cols: number
  rows: number
  /** Distance between two neighbouring pieces; a piece is {@link PIECE_OVERLAP} larger. */
  stepX: number
  stepY: number
}

/** The grid a layer is drawn with, or `undefined` when it stays one image (still, or small). */
export function pieceGrid(art: Illustration, layer: IllustrationLayer): PieceGrid | undefined {
  const my = layer.marginY ?? layer.margin
  const fileWidth = art.width + 2 * layer.margin
  const fileHeight = art.height + 2 * my
  if (!layer.rate || (!layer.crop && fileWidth <= WHOLE_LAYER_MAX && fileHeight <= WHOLE_LAYER_MAX)) {
    return undefined
  }

  const x = layer.crop ? -layer.crop.left : -layer.margin
  const width = layer.crop ? art.width + layer.crop.left + layer.crop.right : fileWidth
  const cols = Math.ceil(width / PIECE_SIZE)
  const rows = Math.ceil(fileHeight / PIECE_SIZE)
  return {
    x,
    y: -my,
    cols,
    rows,
    // Whole px, so pieces line up on whole canvas px
    stepX: Math.ceil(width / cols),
    stepY: Math.ceil(fileHeight / rows),
  }
}

/** One image of a layer: a part of the layer file, placed over the stage. */
export interface LayerPiece {
  /** Unique within the layer. */
  key: string
  /** File path, with the view box when the piece shows only a part of the file. */
  src: string
  /** Placement over the stage, as percentages of its box. */
  style: Record<string, string>
  /** Top of the piece and its height, in canvas px (to cut pieces at a canvas position in CSS). */
  top: number
  height: number
}

/** Splits a layer into the images to draw: one for the whole file, or a grid for a big moving layer. */
export function layerPieces(art: Illustration, layer: IllustrationLayer): LayerPiece[] {
  const grid = pieceGrid(art, layer)
  if (!grid) {
    const my = layer.marginY ?? layer.margin
    return [{ key: layer.src, src: layer.src, style: layerBox(art, layer), top: -my, height: art.height + 2 * my }]
  }

  const { x: x0, y: y0, cols, rows, stepX, stepY } = grid
  const w = stepX + PIECE_OVERLAP
  const h = stepY + PIECE_OVERLAP
  // Pieces that show nothing are not drawn (list made by scripts/find-empty-pieces.ts)
  const empty = new Set((emptyPieces as Record<string, number[]>)[layer.src])
  const pieces: LayerPiece[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (empty.has(r * cols + c)) {
        continue
      }
      const x = x0 + c * stepX
      const y = y0 + r * stepY
      pieces.push({
        key: `${x},${y}`,
        // The file's own coordinates are the canvas ones (its view box starts at minus the padding)
        src: `${layer.src}#svgView(viewBox(${x},${y},${w},${h}))`,
        style: {
          left: `${x / art.width * 100}%`,
          top: `${y / art.height * 100}%`,
          width: `${w / art.width * 100}%`,
          height: `${h / art.height * 100}%`,
        },
        top: y,
        height: h,
      })
    }
  }
  return pieces
}

/** Places a padded layer so its scene canvas covers the stage box exactly (percentages of the stage). */
export function layerBox(art: Illustration, layer: IllustrationLayer) {
  const { width, height } = art
  const m = layer.margin
  const my = layer.marginY ?? m
  return {
    left: `${-m / width * 100}%`,
    top: `${-my / height * 100}%`,
    width: `${(width + 2 * m) / width * 100}%`,
    height: `${(height + 2 * my) / height * 100}%`,
  }
}
