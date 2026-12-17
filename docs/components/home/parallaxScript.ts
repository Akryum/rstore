/*
 * Script-driven parallax: the fallback for browsers that cannot drive the layers from the scroll
 * position in CSS (see parallax.css). One scroll listener and one animation frame serve every art.
 */
import type { ParallaxOrigin } from './useParallax'

/** One element driven by the parallax loop. */
interface Instance {
  root: HTMLElement
  origin: ParallaxOrigin
  /** Whether the root is near the viewport (only those are updated). */
  visible: boolean
  /** Last distance written to the root, to skip writes that would change nothing. */
  written: number
}

/** Every mounted instance, all driven by the single scroll listener and animation frame below. */
const instances = new Set<Instance>()
let frame = 0
let reducedMotion = false
/** Tells which instances are near the viewport; exists while at least one instance is mounted. */
let observer: IntersectionObserver | undefined
let stopListening: (() => void) | undefined

/** Distance scrolled since the rest position of the art, in px (positive once scrolled further down). */
function measure(instance: Instance) {
  if (instance.origin === 'top') {
    return window.scrollY
  }
  const rect = instance.root.getBoundingClientRect()
  // Beyond the transit (art far off screen) the offset stops growing; inside it, it is linear
  const limit = (window.innerHeight + rect.height) * 0.6
  const distance = window.innerHeight / 2 - (rect.top + rect.height / 2)
  return Math.min(limit, Math.max(-limit, distance))
}

/**
 * Animation frame shared by every instance: all the measures first, then all the writes, so the
 * page is laid out once per frame instead of once per instance (a write followed by a read forces
 * a synchronous layout).
 */
function tick() {
  frame = 0
  if (reducedMotion) {
    return
  }
  const active = [...instances].filter(instance => instance.visible)
  const distances = active.map(measure)
  active.forEach((instance, i) => {
    // Rounded to 0.01px, as the offset is not visible below that; also lets clamped art skip the write
    const distance = Math.round(distances[i] * 100) / 100
    if (distance !== instance.written) {
      instance.written = distance
      // Layers read this variable (see parallax.css): one write moves every layer of the art
      instance.root.style.setProperty('--parallax-distance', String(distance))
    }
  })
}

/** Requests a frame when the effect can run and none is pending. */
function schedule() {
  if (!frame && !reducedMotion && !document.hidden) {
    frame = requestAnimationFrame(tick)
  }
}

/** Starts the shared listeners; returns how to remove them. */
function startListening() {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  /** Reduced motion toggles the effect; the stylesheet drops the transform, putting every layer at rest. */
  const onMotionChange = () => {
    reducedMotion = motion.matches
    schedule()
  }
  onMotionChange()

  const options = { passive: true }
  motion.addEventListener('change', onMotionChange)
  window.addEventListener('scroll', schedule, options)
  window.addEventListener('resize', schedule, options)
  document.addEventListener('visibilitychange', schedule)

  // Only a performance gate: the margin is a whole viewport so the layers are always in place
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      for (const instance of instances) {
        if (instance.root === entry.target) {
          instance.visible = entry.isIntersecting
        }
      }
    }
    schedule()
  }, { rootMargin: '100% 0px' })

  return () => {
    motion.removeEventListener('change', onMotionChange)
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    document.removeEventListener('visibilitychange', schedule)
    observer?.disconnect()
    observer = undefined
    cancelAnimationFrame(frame)
    frame = 0
  }
}

/**
 * Drives `root` from the shared scroll loop, for browsers without scroll-driven animations;
 * returns how to stop.
 */
export function registerScriptParallax(root: HTMLElement, origin: ParallaxOrigin) {
  const instance: Instance = { root, origin, visible: false, written: Number.NaN }
  instances.add(instance)
  stopListening ??= startListening()
  observer?.observe(root)

  return () => {
    observer?.unobserve(root)
    instances.delete(instance)
    if (!instances.size) {
      stopListening?.()
      stopListening = undefined
    }
  }
}
