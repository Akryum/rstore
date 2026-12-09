<script lang="ts" setup>
import { Icon } from '@iconify/vue'
import { onBeforeUnmount, ref } from 'vue'

const props = withDefaults(defineProps<{
  /** `outline`: ink border on light surfaces. `solid`: ink pill on colored surfaces. */
  variant?: 'outline' | 'solid'
}>(), {
  variant: 'outline',
})

/** Install command copied to the clipboard. */
const command = 'npm i @rstore/vue'

/** True for a short moment after a successful copy. */
const copied = ref(false)
let resetTimeout: ReturnType<typeof setTimeout> | undefined

/**
 * Copy the install command and briefly show a confirmation icon.
 */
async function copy() {
  if (typeof navigator === 'undefined' || !navigator.clipboard) {
    return
  }
  try {
    await navigator.clipboard.writeText(command)
    copied.value = true
    clearTimeout(resetTimeout)
    resetTimeout = setTimeout(() => {
      copied.value = false
    }, 1800)
  }
  catch {
    copied.value = false
  }
}

onBeforeUnmount(() => {
  clearTimeout(resetTimeout)
})
</script>

<template>
  <button
    type="button"
    class="install-pill rs-pill"
    :class="props.variant === 'solid' ? 'rs-pill-solid is-solid' : 'rs-pill-outline'"
    :aria-label="copied ? 'Install command copied' : `Copy install command: ${command}`"
    @click="copy()"
  >
    <code>{{ command }}</code>
    <Icon
      :icon="copied ? 'lucide:check' : 'lucide:copy'"
      class="install-pill-icon"
      aria-hidden="true"
    />
  </button>
</template>

<style scoped>
.install-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  box-sizing: border-box;
  min-height: 4.25rem;
  padding: 0 1.6rem;
  border: 3px solid var(--home-fg);
  border-radius: 999px;
  background: transparent;
  color: var(--home-fg);
  font-family: var(--home-font-mono);
  font-size: clamp(1rem, 1.4vw, 1.25rem);
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.15s ease;
}

.install-pill.is-solid {
  border-color: var(--home-ink);
  background: var(--home-ink);
  color: var(--home-cream);
}

.install-pill code {
  padding: 0;
  background: none;
  color: inherit;
  font: inherit;
}

.install-pill-icon {
  width: 1em;
  height: 1em;
  opacity: 0.7;
}

.install-pill:hover {
  transform: translateY(-2px);
}

.install-pill:focus-visible {
  outline: 3px solid var(--home-mustard);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .install-pill {
    transition: none;
  }

  .install-pill:hover {
    transform: none;
  }
}
</style>
