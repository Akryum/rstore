/**
 * Finds the pieces of the moving illustration layers that show nothing (fully transparent), and
 * writes them to components/home/emptyPieces.json so they are not drawn: sparse layers such as
 * stars leave many of their pieces empty, and every image costs time on every scroll frame.
 *
 * Run it after changing the size, crop or artwork of a layer: `node docs/scripts/find-empty-pieces.ts`
 * (needs Playwright's Chromium to draw the files).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { PIECE_OVERLAP, pieceGrid } from '../components/home/layerPieces.ts'
import { illustrations } from '../components/home/parallaxLayers.ts'

const publicDir = new URL('../public', import.meta.url)
const output = new URL('../components/home/emptyPieces.json', import.meta.url)

const browser = await chromium.launch()
const page = await browser.newPage()
const empty: Record<string, number[]> = {}

for (const art of Object.values(illustrations)) {
  for (const layer of art.layers) {
    const grid = pieceGrid(art, layer)
    if (!grid) {
      continue
    }
    const svg = readFileSync(`${publicDir.pathname}${layer.src}`, 'utf8')
    // Draws the whole file at its own size, then looks for a visible pixel in the area of each piece
    const filled: boolean[] = await page.evaluate(async ({ svg, grid, overlap }) => {
      const image = new Image()
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
      await image.decode()
      const [viewX, viewY, width, height] = /viewBox="([-\d. ]+)"/.exec(svg)![1].split(/\s+/).map(Number)
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')!
      context.drawImage(image, 0, 0, width, height)
      const result: boolean[] = []
      for (let row = 0; row < grid.rows; row++) {
        for (let col = 0; col < grid.cols; col++) {
          const left = Math.max(0, Math.floor(grid.x + col * grid.stepX - viewX))
          const top = Math.max(0, Math.floor(grid.y + row * grid.stepY - viewY))
          const right = Math.min(width, Math.ceil(grid.x + (col + 1) * grid.stepX + overlap - viewX))
          const bottom = Math.min(height, Math.ceil(grid.y + (row + 1) * grid.stepY + overlap - viewY))
          let visible = false
          if (right > left && bottom > top) {
            const pixels = context.getImageData(left, top, right - left, bottom - top).data
            for (let i = 3; i < pixels.length && !visible; i += 4) {
              visible = pixels[i] > 0
            }
          }
          result.push(visible)
        }
      }
      return result
    }, { svg, grid, overlap: PIECE_OVERLAP })

    const indexes = filled.flatMap((visible, index) => visible ? [] : [index])
    if (indexes.length) {
      empty[layer.src] = indexes
    }
    console.log(`${layer.src}: ${filled.length - indexes.length}/${filled.length} pieces drawn`)
  }
}

await browser.close()
writeFileSync(output, `${JSON.stringify(empty)}\n`)
