<script lang="ts" setup>
import { onMounted, ref } from 'vue'
import { rstoreShikiTheme } from '../../.vitepress/theme/shiki-theme'

const props = defineProps<{
  /** TypeScript source code to display. */
  code: string
}>()

/** Highlighted HTML, empty until shiki finished on the client (plain text is shown meanwhile). */
const html = ref('')

onMounted(async () => {
  try {
    // Lazy import keeps shiki out of the initial bundle
    const { codeToHtml } = await import('shiki')
    html.value = await codeToHtml(props.code, {
      lang: 'ts',
      theme: rstoreShikiTheme,
    })
  }
  catch {
    html.value = ''
  }
})
</script>

<template>
  <div
    v-if="html"
    class="home-code"
    v-html="html"
  />
  <pre
    v-else
    class="home-code"
  ><code>{{ code }}</code></pre>
</template>

<style scoped>
.home-code {
  margin: 0;
  overflow-x: auto;
  font-family: var(--home-font-mono);
  color: var(--home-code-fg, #f1e6c8);
  white-space: pre;
}

.home-code :deep(pre) {
  margin: 0;
  padding: 0;
  background: transparent !important;
}

.home-code :deep(code),
.home-code code {
  font-family: inherit;
  font-size: inherit;
  line-height: inherit;
}
</style>
