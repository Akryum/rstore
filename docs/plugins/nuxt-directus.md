# Nuxt + Directus {#nuxt-directus}

`@rstore/nuxt-directus` generates rstore collections from a [Directus](/plugins/directus/) instance and registers the Directus plugin in Nuxt. Queries, cache filtering, schema generation and options are shared with the Vite integration: see the [Directus connector](/plugins/directus/).

## Install {#install}

::: code-group

```sh [npm]
npm install @rstore/nuxt-directus
```

```sh [pnpm]
pnpm add @rstore/nuxt-directus
```

:::

## Setup {#setup}

1. [Create an admin token](/plugins/directus/#admin-token) and store it in `.env`.
2. Add the module and its options:

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: [
    '@rstore/nuxt-directus',
  ],

  rstoreDirectus: {
    url: 'https://your-directus-instance.com',
    adminToken: process.env.DIRECTUS_TOKEN,
  },
})
```

The module depends on `@rstore/nuxt` and introspects Directus at build time. When `url` or `adminToken` is missing it logs a warning and skips generation. See [Options](/plugins/directus/#options).

## Usage {#usage}

`Todos` is the Directus collection name exposed on the store:

```vue [app.vue]
<script lang="ts" setup>
const store = useStore()

const filter = ref<'all' | 'unfinished' | 'finished'>('all')
const { data: todos } = await store.Todos.query(q => q.many({
  filter: filter.value === 'all'
    ? undefined
    : { completed: { _eq: filter.value === 'finished' } },
}))
</script>
```

The query uses Directus [filter rules](https://docs.directus.io/reference/filter-rules), also evaluated client-side when the cache can do it safely. The module also auto-imports `useDirectus()`, which returns the Directus SDK client.

## Extension points {#hooks}

The module registers the Directus plugin through `@rstore/nuxt`, so it takes part in [plugin ordering](/guide/plugin/setup) and [hooks](/guide/plugin/hooks).

## See also {#see-also}

- [Directus connector](/plugins/directus/)
- [Vite + Directus](/plugins/vite-directus)
