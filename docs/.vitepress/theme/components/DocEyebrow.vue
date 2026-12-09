<script setup lang="ts">
import type { DefaultTheme } from 'vitepress/theme-without-fonts'
import { useData } from 'vitepress'
import { useLayout } from 'vitepress/theme-without-fonts'
import { computed } from 'vue'

const { page } = useData()
const { sidebar } = useLayout()

/**
 * Normalizes a sidebar link or page path so both can be compared
 * (`/guide/data/query.html`, `guide/data/query.md` => `/guide/data/query`).
 */
function normalizePath(path: string): string {
  return `/${path}`
    .replace(/^\/+/, '/')
    .replace(/(?:index)?\.(?:md|html)$/, '')
    .replace(/\/$/, '')
}

/**
 * Whether the sidebar item, or one of its descendants, links to `path`.
 */
function containsPath(item: DefaultTheme.SidebarItem, path: string): boolean {
  if (item.link && normalizePath(item.link) === path)
    return true
  return item.items?.some(child => containsPath(child, path)) ?? false
}

/**
 * Text of the top-level sidebar group holding the current page, shown as a
 * mono eyebrow above the page title. Top-level links have no eyebrow.
 */
const groupText = computed(() => {
  const path = normalizePath(page.value.relativePath)
  const group = sidebar.value.find(item => item.items?.length && containsPath(item, path))
  return group?.text
})
</script>

<template>
  <div v-if="groupText" class="rs-eyebrow rs-doc-eyebrow">
    {{ groupText }}
  </div>
</template>
