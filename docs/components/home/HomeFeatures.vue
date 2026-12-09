<script lang="ts" setup>
/** Feature grid entries, each linking to its guide page. */
const features = [
  {
    title: 'Fetch policies',
    description: 'Choose per query between cache-first, cache-and-fetch, fetch-only and more.',
    href: '/guide/data/query',
  },
  {
    title: 'Co-located queries',
    description: 'Each component queries its own data and reads from the shared cache.',
    href: '/guide/data/query',
  },
  {
    title: 'Relations',
    description: 'Resolve related records from the cache and load them with include.',
    href: '/guide/schema/relations',
  },
  {
    title: 'Form objects',
    description: 'Track changed fields, validation and submit state, including relations.',
    href: '/guide/data/form',
  },
  {
    title: 'Mutation history',
    description: 'Inspect recent successful mutations with a bounded history.',
    href: '/guide/data/mutation',
  },
  {
    title: 'Request batching',
    description: 'Group reads and writes from the same tick into one request.',
    href: '/guide/data/batching',
  },
  {
    title: 'Batch writes',
    description: 'Create, update and delete several records in a single call.',
    href: '/guide/data/mutation',
  },
  {
    title: 'Custom mutations',
    description: 'Define typed server actions that go through the same pipeline.',
    href: '/guide/data/mutation',
  },
  {
    title: 'Live queries',
    description: 'Subscribe to realtime updates over WebSockets or SSE.',
    href: '/guide/data/live',
  },
  {
    title: 'Offline support',
    description: 'Persist the cache and queue writes until the network returns.',
    href: '/guide/data/offline',
  },
  {
    title: 'Computed fields',
    description: 'Derive fields on records, typed and reactive.',
    href: '/guide/schema/collection',
  },
  {
    title: 'Schema validation',
    description: 'Validate records with any Standard Schema library.',
    href: '/guide/schema/collection',
  },
  {
    title: 'Modules',
    description: 'Share state and logic such as the current user across components.',
    href: '/guide/data/module',
  },
  {
    title: 'Multiple sources',
    description: 'Mix REST, GraphQL and databases with scopeId.',
    href: '/guide/schema/federation',
  },
  {
    title: 'Plugin hooks',
    description: 'Intercept fetching, caching, mutations and subscriptions.',
    href: '/guide/plugin/hooks',
  },
  {
    title: 'Collection defaults',
    description: 'Set shared options like getKey once for every collection.',
    href: '/guide/schema/collection-defaults',
  },
  {
    title: 'Devtools',
    description: 'Inspect collections, cache, history, subscriptions and modules.',
    href: '/guide/devtools',
  },
  {
    title: 'TypeScript',
    description: 'Inferred types for collections, queries, includes and mutations.',
    href: '/guide/schema/collection',
  },
]
</script>

<template>
  <section class="features">
    <div class="home-container">
      <h2 class="home-display rs-display">
        Features
      </h2>

      <ul class="features-grid">
        <li
          v-for="(feature, index) in features"
          :key="feature.title"
        >
          <a
            :href="feature.href"
            class="feature"
          >
            <span
              class="feature-number"
              aria-hidden="true"
            >{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="feature-title">{{ feature.title }}</span>
            <span class="feature-description">{{ feature.description }}</span>
          </a>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.features {
  background: var(--home-bg);
  color: var(--home-fg);
  padding: 90px 0 110px;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 30px 20px;
  margin: 70px 0 0;
  padding: 0;
  list-style: none;
}

.features-grid li {
  margin: 0;
}

.feature {
  display: flex;
  flex-direction: column;
  min-height: 200px;
  padding-top: 20px;
  border-top: 4px solid var(--home-fg);
  color: inherit;
  text-decoration: none;
}

.feature-number {
  color: var(--home-red);
  font-family: var(--home-font-mono);
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: 0.19em;
}

.feature-title {
  margin-top: 10px;
  font-family: var(--home-font-display);
  font-size: clamp(1.625rem, 2.4vw, 2.125rem);
  font-weight: 900;
  line-height: 1.2;
  letter-spacing: -0.035em;
}

.feature:hover .feature-title,
.feature:focus-visible .feature-title {
  text-decoration: underline;
  text-decoration-thickness: 3px;
  text-underline-offset: 6px;
}

.feature-description {
  margin-top: 10px;
  color: var(--home-muted);
  font-size: clamp(1.0625rem, 1.35vw, 1.1875rem);
  line-height: 1.45;
}

@media (max-width: 1099px) {
  .features-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .feature {
    min-height: 0;
    padding-bottom: 24px;
  }
}

@media (max-width: 639px) {
  .features {
    padding: 64px 0 80px;
  }

  .features-grid {
    grid-template-columns: 1fr;
    margin-top: 40px;
  }
}
</style>
