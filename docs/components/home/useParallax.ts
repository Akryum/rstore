import type { Ref } from 'vue'
import { onMounted, onUnmounted } from 'vue'

/**
 * Where the art's rest position (zero offset) is:
 * - `top`: the art at the top of the page, at rest when the page is not scrolled;
 * - `center`: at rest when the centre of the art is at the centre of the viewport.
 */
export type ParallaxOrigin = 'top' | 'center'

/** A layer element with its parallax rate read from `data-parallax-rate`. */
interface Layer {
  el: HTMLElement
  /** Share of the scroll the layer lags behind the page (negative: runs ahead of it). */
  rate: number
}

/**
 * Scroll parallax for the layers inside `root` that carry `data-parallax-rate`.
 *
 * The page scrolls 1:1; a layer with rate `r` scrolls `r` slower (or faster when negative), so
 * its offset from its normal place is `r * scrolled distance since its rest position`. This is
 * linear everywhere, with no clamp and no dead zone: it moves for as long as the art is near the
 * viewport. Only `translate3d` is written, once per animation frame; reduced motion keeps every
 * layer at rest.
 */
export function useParallax(root: Ref<HTMLElement | null | undefined>, origin: ParallaxOrigin) {
  let layers: Layer[] = []
  let frame = 0
  let visible = false
  let enabled = false
  let cleanup: (() => void)[] = []

  /** Distance scrolled since the rest position of the art, in px (positive once scrolled further down). */
  function scrolled(el: HTMLElement) {
    if (origin === 'top') {
      return window.scrollY
    }
    const rect = el.getBoundingClientRect()
    // Beyond the transit (art far off screen) the offset stops growing; inside it, it is linear
    const limit = (window.innerHeight + rect.height) * 0.6
    const distance = window.innerHeight / 2 - (rect.top + rect.height / 2)
    return Math.min(limit, Math.max(-limit, distance))
  }

  /** Animation frame: writes every layer transform from the current scroll position. */
  function tick() {
    frame = 0
    if (!root.value || !enabled) {
      return
    }
    const distance = scrolled(root.value)
    for (const layer of layers) {
      layer.el.style.transform = `translate3d(0, ${(layer.rate * distance).toFixed(2)}px, 0)`
    }
  }

  /** Requests a frame when the effect can run and none is pending. */
  function schedule() {
    if (!frame && enabled && visible && !document.hidden) {
      frame = requestAnimationFrame(tick)
    }
  }

  /** Adds a passive listener and remembers how to remove it. */
  function listen(source: EventTarget, type: string, handler: EventListener) {
    source.addEventListener(type, handler, { passive: true })
    cleanup.push(() => source.removeEventListener(type, handler))
  }

  onMounted(() => {
    const el = root.value
    if (!el) {
      return
    }
    layers = [...el.querySelectorAll<HTMLElement>('[data-parallax-rate]')].map(layer => ({
      el: layer,
      rate: Number(layer.dataset.parallaxRate) || 0,
    })).filter(layer => layer.rate)

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    /** Reduced motion toggles the effect; disabling puts every layer back at rest. */
    const update = () => {
      enabled = !motion.matches
      for (const layer of layers) {
        // Promote moving layers only while parallax runs, so static rendering stays plain
        layer.el.style.willChange = enabled ? 'transform' : ''
        if (!enabled) {
          layer.el.style.transform = ''
        }
      }
      schedule()
    }
    listen(motion, 'change', update)
    listen(window, 'scroll', schedule)
    listen(window, 'resize', schedule)
    listen(document, 'visibilitychange', schedule)

    // Only a performance gate: the margin is a whole viewport so the layers are always in place
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      schedule()
    }, { rootMargin: '100% 0px' })
    observer.observe(el)
    cleanup.push(() => observer.disconnect())
    update()
  })

  onUnmounted(() => {
    cleanup.forEach(fn => fn())
    cleanup = []
    cancelAnimationFrame(frame)
  })
}
