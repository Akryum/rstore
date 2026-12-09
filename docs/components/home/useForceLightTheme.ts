import { useData } from 'vitepress'
import { onBeforeUnmount, onMounted } from 'vue'

/** Class set on the root element while the landing page is shown; hides the appearance switch. */
const FORCED_CLASS = 'rs-force-light'

/**
 * Keeps the page in the light theme regardless of the visitor's appearance preference.
 * VitePress toggles `dark` on `<html>`; an observer strips it again while the page is mounted
 * and the previous theme is restored when leaving.
 */
export function useForceLightTheme() {
  const { isDark } = useData()
  const root = typeof document === 'undefined' ? null : document.documentElement
  let observer: MutationObserver | undefined

  /** Removes the dark class if VitePress added it. */
  function stripDark() {
    if (root?.classList.contains('dark')) {
      root.classList.remove('dark')
    }
  }

  onMounted(() => {
    if (!root) {
      return
    }
    root.classList.add(FORCED_CLASS)
    stripDark()
    observer = new MutationObserver(stripDark)
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
    root?.classList.remove(FORCED_CLASS)
    // VitePress only re-applies the class when the preference changes, so restore it ourselves
    root?.classList.toggle('dark', isDark.value)
  })
}
