<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { useLayout } from 'vitepress/theme-without-fonts'

const { theme, frontmatter } = useData()
const { hasSidebar } = useLayout()

/**
 * Footer link columns (titles render as mono eyebrows).
 */
const columns: { title: string, links: { text: string, link: string }[] }[] = [
  {
    title: 'Guide',
    links: [
      { text: 'Getting started', link: '/guide/getting-started' },
      { text: 'Learn more', link: '/guide/learn-more' },
      { text: 'Devtools', link: '/guide/devtools' },
    ],
  },
  {
    title: 'Data',
    links: [
      { text: 'Query', link: '/guide/data/query' },
      { text: 'Mutation', link: '/guide/data/mutation' },
      { text: 'Offline', link: '/guide/data/offline' },
    ],
  },
  {
    title: 'Plugins',
    links: [
      { text: 'Nuxt + Drizzle', link: '/plugins/nuxt-drizzle' },
      { text: 'Nuxt + Directus', link: '/plugins/nuxt-directus' },
      { text: 'Vite + Directus', link: '/plugins/vite-directus' },
    ],
  },
  {
    title: 'Project',
    links: [
      { text: 'GitHub', link: 'https://github.com/Akryum/rstore' },
      { text: 'Changelog', link: 'https://github.com/Akryum/rstore/blob/main/CHANGELOG.md' },
    ],
  },
]

/**
 * Resolves internal links against the site base, keeps external ones.
 */
function resolveLink(link: string): string {
  return /^https?:/.test(link) ? link : withBase(link)
}
</script>

<template>
  <footer v-if="theme.footer && frontmatter.footer !== false" class="VPFooter" :class="{ 'has-sidebar': hasSidebar }">
    <div class="container">
      <div class="top">
        <div class="brand">
          <a :href="withBase('/')" class="wordmark">
            <span class="rs-logo-mark" aria-hidden="true" />
            <span class="rs-wordmark"><span class="rs-wordmark-r">r</span>store</span>
          </a>
          <p class="tagline">
            Local-first data store for Vue and Nuxt.
          </p>
        </div>

        <nav class="columns" aria-label="Footer">
          <div v-for="column of columns" :key="column.title" class="column">
            <div class="rs-eyebrow column-title">
              {{ column.title }}
            </div>
            <a
              v-for="item of column.links"
              :key="item.link"
              :href="resolveLink(item.link)"
              :target="/^https?:/.test(item.link) ? '_blank' : undefined"
              class="column-link"
            >{{ item.text }}</a>
          </div>
        </nav>
      </div>

      <div class="bottom">
        <div class="legal">
          <p v-if="theme.footer.message" class="message" v-html="theme.footer.message" />
          <p v-if="theme.footer.copyright" class="copyright" v-html="theme.footer.copyright" />
        </div>

        <a href="https://directus.io" target="_blank" class="directus" aria-label="Directus">
          <img src="/directus.svg" alt="directus logo" class="size-8 object-contain">
        </a>
      </div>
    </div>
  </footer>
</template>

<style scoped>
/* Ink band with cream text; only rendered on pages without a sidebar. */
.VPFooter {
  position: relative;
  z-index: var(--vp-z-index-footer);
  padding: 3.5rem 1.5rem 2rem;
  background-color: var(--rs-ink);
  color: var(--rs-cream);
}

.VPFooter.has-sidebar {
  display: none;
}

@media (min-width: 48rem) {
  .VPFooter {
    padding: 4rem 2.5rem 2.5rem;
  }
}

.container {
  margin: 0 auto;
  max-width: calc(var(--vp-layout-max-width) - 5rem);
}

.top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 2.5rem;
}

.wordmark {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  font-family: var(--rs-font-display);
  font-size: 1.625rem;
  font-weight: 900;
  letter-spacing: -0.04em;
  color: var(--rs-cream);
}

.wordmark .rs-logo-mark {
  --rs-logo-arm: var(--rs-cream);
  font-size: 1.625rem;
}

.tagline {
  margin-top: 0.75rem;
  font-size: 0.9375rem;
  color: rgb(241 230 200 / 70%);
}

.columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(8rem, auto));
  gap: 2rem 3.5rem;
}

@media (min-width: 48rem) {
  .columns {
    grid-template-columns: repeat(4, auto);
  }
}

.column {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

/* Mustard labels keep contrast on ink (teal would not). */
.column-title {
  margin-bottom: 0.25rem;
  font-size: 0.6875rem;
  color: var(--rs-mustard);
}

.column-link {
  font-size: 0.9375rem;
  color: var(--rs-cream);
  transition: color 0.2s;
}

.column-link:hover {
  color: var(--rs-mustard);
}

.bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  margin-top: 3.5rem;
  border-top: 2px solid rgb(241 230 200 / 15%);
  padding-top: 1.5rem;
}

.message,
.copyright {
  font-family: var(--rs-font-mono);
  font-size: 0.75rem;
  line-height: 1.8;
  color: rgb(241 230 200 / 65%);
}

.legal :deep(a) {
  text-decoration-line: underline;
  text-underline-offset: 2px;
}

.legal :deep(a:hover),
.directus:hover {
  opacity: 0.8;
}
</style>
