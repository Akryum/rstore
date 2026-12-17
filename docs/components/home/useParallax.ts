import type { Ref } from 'vue'
import { onMounted, onUnmounted } from 'vue'
import { registerScriptParallax } from './parallaxScript'
import './parallax.css'

/**
 * Where the art's rest position (zero offset) is:
 * - `top`: the art at the top of the page, at rest when the page is not scrolled;
 * - `center`: at rest when the centre of the art is at the centre of the viewport.
 */
export type ParallaxOrigin = 'top' | 'center'

/** Whether CSS can run animations from the scroll position (then the browser animates off the main thread). */
const hasScrollTimeline = typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()')

/**
 * Scroll-driven mode: the stylesheet animates every layer from the page scroll position, so
 * nothing runs per scroll event. The only script work is publishing where the art sits in the
 * page (`--parallax-top`, `--parallax-h`, in px), which the stylesheet turns into the scroll
 * range of its animation. Returns how to stop.
 */
function startScrollDriven(root: HTMLElement, origin: ParallaxOrigin) {
  if (origin === 'top') {
    root.dataset.parallax = 'scroll-top'
    return () => delete root.dataset.parallax
  }

  /** Writes the offset of the art from the top of the page and its height. */
  function measure() {
    const rect = root.getBoundingClientRect()
    root.style.setProperty('--parallax-top', String(Math.round((rect.top + window.scrollY) * 10) / 10))
    root.style.setProperty('--parallax-h', String(Math.round(rect.height * 10) / 10))
    // Only now is the range known: before that, the animation would run over the wrong range
    root.dataset.parallax = 'scroll-center'
  }

  // The observer calls back once on start, then whenever the art or the page (content above it
  // loading or wrapping differently) changes size
  const observer = new ResizeObserver(measure)
  observer.observe(root)
  observer.observe(document.documentElement)
  return () => {
    observer.disconnect()
    delete root.dataset.parallax
  }
}

/**
 * Scroll parallax for the layers (`.parallax-layer` with a `--parallax-rate` variable) inside `root`.
 *
 * The page scrolls 1:1; a layer with rate `r` scrolls `r` slower (or faster when negative), so
 * its offset from its normal place is `r * scrolled distance since its rest position`. This is
 * linear everywhere, with no dead zone; for `center` it stops growing once the art is a whole
 * transit away from the viewport. Reduced motion keeps every layer at rest.
 *
 * The stylesheet animates the layers from the scroll position when the browser can; otherwise
 * a shared script loop writes one `--parallax-distance` variable per art (see parallaxScript.ts).
 */
export function useParallax(root: Ref<HTMLElement | null | undefined>, origin: ParallaxOrigin) {
  let stop: (() => void) | undefined

  onMounted(() => {
    if (root.value) {
      stop = (hasScrollTimeline ? startScrollDriven : registerScriptParallax)(root.value, origin)
    }
  })

  onUnmounted(() => {
    stop?.()
    stop = undefined
  })
}
