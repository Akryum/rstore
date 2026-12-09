import type { Theme } from 'vitepress'
// The default theme without its bundled Inter: fonts are self-hosted below
import DefaultTheme from 'vitepress/theme-without-fonts'
// https://vitepress.dev/guide/custom-theme
import { h } from 'vue'
import DocEyebrow from './components/DocEyebrow.vue'
// Self-hosted variable fonts (no runtime CDN)
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
// Tailwind entry + design tokens contract
import './style.css'
// VitePress overrides, split by area
import './styles/vitepress-vars.css'
import './styles/utilities.css'
import './styles/typography.css'
import './styles/navbar.css'
import './styles/sidebar.css'
import './styles/outline.css'
import './styles/code.css'
import './styles/containers.css'
import './styles/callouts.css'
import './styles/tables.css'
import './styles/misc.css'

export default {
  extends: DefaultTheme,
  Layout: () => {
    return h(DefaultTheme.Layout, null, {
      // https://vitepress.dev/guide/extending-default-theme#layout-slots
      // CSS logo mark next to the site title (see `.rs-logo-mark`)
      // and the logotype with the leading `r` set apart from `store`
      'nav-bar-title-before': () => [
        h('span', { 'class': 'rs-logo-mark', 'aria-hidden': 'true' }),
        h('span', { class: 'rs-wordmark' }, [h('span', { class: 'rs-wordmark-r' }, 'r'), 'store']),
      ],
      // Sidebar group name above the page title
      'doc-before': () => h(DocEyebrow),
    })
  },
} satisfies Theme
