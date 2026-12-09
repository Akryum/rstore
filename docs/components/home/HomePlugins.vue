<script lang="ts" setup>
/** Official plugins plus the custom hooks entry point. */
const plugins = [
  {
    title: ['Nuxt', 'Drizzle'],
    label: '@rstore/nuxt-drizzle',
    href: '/plugins/nuxt-drizzle',
    tone: 'red',
  },
  {
    title: ['Nuxt', 'Directus'],
    label: '@rstore/nuxt-directus',
    href: '/plugins/nuxt-directus',
    tone: 'teal',
  },
  {
    title: ['Vite', 'Directus'],
    label: '@rstore/vite-directus',
    href: '/plugins/vite-directus',
    tone: 'mustard',
  },
  {
    title: ['Your own', 'hooks'],
    label: 'fetchMany · create',
    href: '/guide/plugin/setup',
    tone: 'ink',
  },
]
</script>

<template>
  <section class="plugins">
    <div class="home-container">
      <h2 class="home-display rs-display plugins-title">
        Plugins
      </h2>

      <ul class="plugins-grid">
        <li
          v-for="plugin in plugins"
          :key="plugin.href"
        >
          <a
            :href="plugin.href"
            class="plugin"
            :class="`is-${plugin.tone}`"
          >
            <span class="plugin-name">{{ plugin.title[0] }}<br>{{ plugin.title[1] }}</span>
            <span class="plugin-label">{{ plugin.label }}</span>
          </a>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.plugins {
  background: var(--home-bg-alt);
  color: var(--home-fg);
  padding: 80px 0 120px;
}

.plugins-title.home-display {
  font-size: clamp(2.25rem, 4.2vw, 3.75rem);
  letter-spacing: -0.05em;
}

.plugins-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 30px;
  margin: 77px 0 0;
  padding: 0;
  list-style: none;
}

.plugins-grid li {
  margin: 0;
}

.plugin {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 24px;
  min-height: 210px;
  padding: 28px 28px 24px;
  color: var(--home-cream);
  text-decoration: none;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.plugin:hover,
.plugin:focus-visible {
  transform: translate(-4px, -4px);
  box-shadow: 8px 8px 0 var(--home-fg);
}

.plugin.is-red {
  background: var(--home-red);
}

.plugin.is-teal {
  background: var(--home-teal);
}

.plugin.is-mustard {
  background: var(--home-mustard);
  color: var(--home-ink);
}

.plugin.is-ink {
  background: var(--home-ink);
}

.dark .plugin.is-ink {
  box-shadow: inset 0 0 0 1px var(--home-line);
}

.plugin-name {
  font-family: var(--home-font-display);
  font-size: clamp(1.75rem, 2.4vw, 2.125rem);
  font-weight: 900;
  line-height: 1;
  letter-spacing: -0.03em;
}

.plugin-label {
  font-family: var(--home-font-mono);
  font-size: 0.875rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  overflow-wrap: anywhere;
}

@media (max-width: 1099px) {
  .plugins-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
    margin-top: 48px;
  }
}

@media (max-width: 559px) {
  .plugins {
    padding: 64px 0 80px;
  }

  .plugins-grid {
    grid-template-columns: 1fr;
  }

  .plugin {
    min-height: 170px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .plugin {
    transition: none;
  }

  .plugin:hover,
  .plugin:focus-visible {
    transform: none;
  }
}
</style>
