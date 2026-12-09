<script lang="ts" setup>
import HomeCode from './HomeCode.vue'
import ParallaxArt from './ParallaxArt.vue'
import { codeDecoArt } from './parallaxLayers'

/** API chips, each linking to the guide section that documents it. */
const apis = [
  { name: 'query', href: '/guide/data/query#query-composables' },
  { name: 'liveQuery', href: '/guide/data/live#live-query' },
  { name: 'findFirst', href: '/guide/data/query#find-first' },
  { name: 'findMany', href: '/guide/data/query#find-many' },
  { name: 'peekFirst', href: '/guide/data/query#peek-first' },
  { name: 'peekMany', href: '/guide/data/query#peek-many' },
  { name: 'create', href: '/guide/data/mutation#create' },
  { name: 'update', href: '/guide/data/mutation#update' },
  { name: 'delete', href: '/guide/data/mutation#delete' },
]

const code = `const store = useStore()

// reactive, cached, SSR-friendly
const { data: todos, loading } =
  await store.todos.query(q => q.many())

async function addTodo() {
  await store.todos.create({
    id: crypto.randomUUID(),
    title: 'Ship the docs',
    completed: false,
  })
}`
</script>

<template>
  <section class="showcase">
    <ParallaxArt
      :art="codeDecoArt"
      class="showcase-deco"
    />

    <div class="showcase-inner home-container">
      <div class="showcase-text">
        <p class="home-eyebrow rs-eyebrow showcase-eyebrow">
          Query &amp; mutate
        </p>
        <h2 class="home-display rs-display showcase-title">
          Query where you use it
        </h2>
        <p class="showcase-lead">
          Each component declares what it reads. Results come from the cache and refresh in the
          background. A mutation updates every query that reads the record.
        </p>
        <ul class="showcase-apis">
          <li
            v-for="api in apis"
            :key="api.name"
          >
            <a
              :href="api.href"
              class="showcase-api"
            >{{ api.name }}</a>
          </li>
        </ul>
      </div>

      <div class="showcase-code">
        <div class="code-window rs-code-window">
          <div class="code-window-bar">
            <span class="code-window-dot is-red" />
            <span class="code-window-dot is-mustard" />
            <span class="code-window-dot is-green" />
            <span class="code-window-file">src/components/Todos.vue</span>
          </div>
          <HomeCode
            :code="code"
            class="code-window-body"
          />
        </div>

        <div
          class="showcase-status"
          aria-hidden="true"
        >
          <span class="status-pill is-mustard">loading: false</span>
          <span class="status-pill is-cream">confirmed: true</span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.showcase {
  position: relative;
  overflow: hidden;
  background: var(--home-teal);
  color: var(--home-cream);
}

/* Decoration spans the full width; its top-right wedge continues the previous section */
.showcase-deco {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  min-width: 1100px;
  max-width: none;
  height: auto;
  pointer-events: none;
}

/* In dark mode the previous section is ink, so redraw the cream wedge with the page background */
.dark .showcase::before {
  content: '';
  position: absolute;
  z-index: 1;
  top: 0;
  left: 0;
  width: max(100%, 1100px);
  aspect-ratio: 1440 / 70;
  background: var(--home-bg);
  clip-path: polygon(0 0, 100% 0, 100% 100%);
}

.showcase-inner {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: minmax(0, 680px) minmax(0, 580px);
  justify-content: space-between;
  gap: 60px;
  padding-top: 150px;
  padding-bottom: 64px;
}

.showcase-eyebrow.home-eyebrow {
  color: var(--home-mustard);
}

.showcase-title.home-display {
  max-width: 7em;
  margin-top: 30px;
  color: var(--home-cream);
  font-size: clamp(2.75rem, 5.4vw, 4.875rem);
}

.showcase-lead {
  max-width: 640px;
  margin: 70px 0 0;
  color: #bcd6d6;
  font-size: clamp(1.125rem, 1.55vw, 1.375rem);
  line-height: 1.5;
}

.showcase-apis {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: 44px 0 0;
  padding: 0;
  list-style: none;
}

.showcase-apis li {
  margin: 0;
}

.showcase-api {
  display: inline-block;
  padding: 10px 20px;
  border: 2px solid var(--home-cream);
  border-radius: 999px;
  color: var(--home-cream);
  font-family: var(--home-font-mono);
  font-size: 1rem;
  font-weight: 700;
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.showcase-api:hover,
.showcase-api:focus-visible {
  background: var(--home-cream);
  color: var(--home-teal);
}

.code-window {
  overflow: hidden;
  border: 3px solid var(--home-ink);
  border-radius: 18px;
  background: var(--home-teal-deep);
  box-shadow: var(--home-shadow-hard);
}

.code-window-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 46px;
  padding: 0 18px;
  background: var(--home-ink);
  color: #99aaaa;
  font-family: var(--home-font-mono);
  font-size: 0.875rem;
}

.code-window-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.code-window-dot.is-red {
  background: var(--home-red);
}

.code-window-dot.is-mustard {
  background: var(--home-mustard);
}

.code-window-dot.is-green {
  background: #5ec37a;
}

.code-window-file {
  margin-left: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.code-window-body {
  min-height: 468px;
  padding: 26px 30px;
  font-size: clamp(0.8125rem, 1.2vw, 1.0625rem);
  line-height: 1.7;
}

.showcase-status {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 40px;
  font-family: var(--home-font-mono);
  font-size: 1rem;
  font-weight: 700;
}

.status-pill {
  padding: 12px 20px;
  border-radius: 999px;
  color: var(--home-ink);
}

.status-pill.is-mustard {
  background: var(--home-mustard);
}

.status-pill.is-cream {
  background: var(--home-cream);
}

@media (max-width: 1099px) {
  .showcase-inner {
    grid-template-columns: minmax(0, 1fr);
    gap: 56px;
    padding-top: 120px;
  }

  .showcase-lead {
    margin-top: 32px;
  }

  .code-window-body {
    min-height: 0;
    padding: 20px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .showcase-api {
    transition: none;
  }
}
</style>
