import type { ElementContent, Properties } from 'hast'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { templateCompilerOptions } from '@tresjs/core'
import { defineConfig } from 'vitepress'
import { rstoreShikiTheme } from './theme/shiki-theme'

const MARKERS: Record<string, 'add' | 'remove'> = {
  '// [!code ++]': 'add',
  '// [!code --]': 'remove',
}

// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: 'rstore',
  description: 'Reactive store',
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }]],
  vue: templateCompilerOptions,
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    // The logo mark and logotype are rendered by the theme (`.rs-logo-mark`, `.rs-wordmark`).
    siteTitle: false,

    nav: [
      { text: 'Guide', link: '/guide/getting-started' },
      {
        text: 'Connectors',
        items: [
          { text: 'Nuxt + Drizzle', link: '/plugins/nuxt-drizzle' },
          { text: 'Directus', link: '/plugins/directus/' },
          { text: 'Monospace', link: '/plugins/monospace/' },
          { text: 'Realtime and CRDT', link: '/plugins/multiplayer' },
        ],
      },
      // { text: 'Demo', link: 'https://rstore-playground.pages.dev/' },
      { text: 'Changelog', link: 'https://github.com/Akryum/rstore/blob/main/CHANGELOG.md' },
    ],

    sidebar: {
      '/guide/': [
        {
          text: 'Introduction',
          items: [
            { text: 'Getting Started', link: '/guide/getting-started' },
            { text: 'About rstore', link: '/guide/learn-more' },
          ],
        },
        {
          text: 'Schema',
          items: [
            { text: 'Collection', link: '/guide/schema/collection' },
            { text: 'Relations', link: '/guide/schema/relations' },
            { text: 'Federation', link: '/guide/schema/federation' },
            { text: 'Collection defaults', link: '/guide/schema/collection-defaults' },
          ],
        },
        {
          text: 'Data',
          items: [
            { text: 'Query', link: '/guide/data/query' },
            { text: 'Pagination', link: '/guide/data/pagination' },
            { text: 'Mutation', link: '/guide/data/mutation' },
            { text: 'Form Object', link: '/guide/data/form' },
            { text: 'Live data', link: '/guide/data/live' },
            { text: 'Cache', link: '/guide/data/cache' },
            { text: 'Exact cache', link: '/guide/data/exact-cache' },
            { text: 'Batching', link: '/guide/data/batching' },
            { text: 'Module', link: '/guide/data/module' },
            { text: 'Offline', link: '/guide/data/offline' },
          ],
        },
        {
          text: 'Plugin authoring',
          items: [
            { text: 'Setup', link: '/guide/plugin/setup' },
            {
              text: 'Hooks',
              link: '/guide/plugin/hooks',
              collapsed: true,
              items: [
                { text: 'Fetch', link: '/guide/plugin/hooks/fetch' },
                { text: 'Mutation', link: '/guide/plugin/hooks/mutation' },
                { text: 'Cache', link: '/guide/plugin/hooks/cache' },
                { text: 'Realtime', link: '/guide/plugin/hooks/realtime' },
                { text: 'Batch', link: '/guide/plugin/hooks/batch' },
                { text: 'Sync', link: '/guide/plugin/hooks/sync' },
                { text: 'Lifecycle', link: '/guide/plugin/hooks/lifecycle' },
              ],
            },
          ],
        },
        { text: 'Devtools', link: '/guide/devtools' },
        {
          text: 'Migration',
          items: [
            { text: 'From 0.7 to 0.8', link: '/guide/migration/v0_8' },
            { text: 'From 0.6 to 0.7', link: '/guide/migration/v0_7' },
            { text: 'Devtools', link: '/guide/migration/devtools' },
          ],
        },
      ],
      '/plugins/': [
        {
          text: 'Drizzle',
          items: [
            { text: 'Nuxt + Drizzle', link: '/plugins/nuxt-drizzle' },
            { text: 'Vite + Drizzle', link: '/plugins/drizzle' },
            { text: 'Configuration', link: '/plugins/nuxt-drizzle/configuration' },
            { text: 'Realtime', link: '/plugins/nuxt-drizzle/realtime' },
            { text: 'Realtime protocol', link: '/plugins/nuxt-drizzle/realtime-protocol' },
            { text: 'Hooks recipes', link: '/plugins/nuxt-drizzle/hooks-recipes' },
            { text: 'Scopes and create placement', link: '/plugins/nuxt-drizzle/scopes-and-create-placement' },
          ],
        },
        {
          text: 'Directus',
          items: [
            { text: 'Overview', link: '/plugins/directus/' },
            { text: 'Nuxt + Directus', link: '/plugins/nuxt-directus' },
            { text: 'Vite + Directus', link: '/plugins/vite-directus' },
          ],
        },
        {
          text: 'Monospace',
          items: [
            { text: 'Overview', link: '/plugins/monospace/' },
            { text: 'Relations', link: '/plugins/monospace/relations' },
            { text: 'Offline schema', link: '/plugins/monospace/offline-schema' },
            { text: 'Nuxt + Monospace', link: '/plugins/nuxt-monospace' },
            { text: 'Vite + Monospace', link: '/plugins/vite-monospace' },
          ],
        },
        {
          text: 'Realtime',
          items: [
            { text: 'Overview', link: '/plugins/multiplayer' },
            { text: 'Client', link: '/plugins/multiplayer-client' },
            { text: 'Server', link: '/plugins/multiplayer-server' },
            { text: 'CRDT', link: '/plugins/crdt' },
          ],
        },
        {
          text: 'Build a connector',
          items: [
            { text: 'Connector toolkit', link: '/plugins/connector-toolkit' },
          ],
        },
      ],
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/Akryum/rstore' },
    ],

    search: {
      provider: 'local',
    },

    editLink: {
      pattern: 'https://github.com/Akryum/rstore/edit/main/docs/:path',
    },

    outline: 'deep',

    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2025-present Guillaume Chau and contributors',
    },
  },

  lastUpdated: true,

  vite: {
    plugins: [
      tailwindcss(),
    ],

    resolve: {
      alias: [
        {
          find: /^.*\/VPFooter\.vue$/,
          replacement: fileURLToPath(new URL('./theme/components/Footer.vue', import.meta.url)),
        },
      ],
    },
  },

  markdown: {
    // Code blocks always sit on a deep teal window: one theme for both modes
    theme: rstoreShikiTheme,
    codeTransformers: [
      {
        line(line) {
          const lastThree = line.children.slice(-3)
          if (lastThree.length !== 3)
            return
          if (!lastThree.every(isSingleTextElement))
            return

          const texts = lastThree.map(el => el.children[0])
          const joined = texts
            .map(t => t.value)
            .join('')
            .trim()

          const kind = MARKERS[joined]
          if (!kind)
            return

          texts.forEach(t => (t.value = ''))
          this.addClassToHast(this.pre, 'has-diff')
          this.addClassToHast(line, ['diff', kind])
        },
      },
    ],
  },
})

function isSingleTextElement(node: ElementContent): node is {
  type: 'element'
  tagName: string
  properties: Properties
  children: [{ type: 'text', value: string }]
} {
  return (
    node.type === 'element'
    && Array.isArray(node.children)
    && node.children.length === 1
    && node.children[0]!.type === 'text'
  )
}
