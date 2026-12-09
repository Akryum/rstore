# Nuxt + Monospace {#nuxt-monospace}

`@rstore/nuxt-monospace` generates rstore collections from a [Monospace](/plugins/monospace/) workspace and registers the Monospace REST plugin in Nuxt. Querying, mutations, relations and options are shared with the Vite integration: see the [Monospace connector](/plugins/monospace/).

## Install {#install}

::: code-group

```sh [npm]
npm install @rstore/nuxt-monospace
```

```sh [pnpm]
pnpm add @rstore/nuxt-monospace
```

:::

## Setup {#setup}

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: [
    '@rstore/nuxt-monospace',
  ],

  rstoreMonospace: {
    url: 'https://your-monospace-instance.com',
    workspace: 'your-workspace',
    schemaApiKey: process.env.MONOSPACE_API_KEY,
  },
})
```

The module depends on `@rstore/nuxt` and loads the schema at build time. When `url` or `workspace` is missing it logs a warning and skips generation. All config keys are listed in [Options](/plugins/monospace/#options); to generate from local files, see [Offline schema generation](/plugins/monospace/offline-schema).

## Usage {#usage}

Use `useStore()` to query the generated collections:

```vue [app.vue]
<script lang="ts" setup>
const store = useStore()

const { data: todos } = await store.Todos.query(q => q.many({
  fields: ['id', 'title', 'completed'],
  filter: {
    completed: { _eq: false },
  },
}))
</script>
```

The module also auto-imports `useMonospace()`, which returns the REST client registered by the plugin:

```ts
const monospace = useMonospace()
const todos = await monospace.readMany('Todos', { limit: 10 })
```

## Extension points {#hooks}

The module registers the Monospace plugin through `@rstore/nuxt`, so it takes part in the regular [plugin ordering](/guide/plugin/setup) and [hooks](/guide/plugin/hooks).

## See also {#see-also}

- [Monospace connector](/plugins/monospace/)
- [Monospace relations](/plugins/monospace/relations)
- [Vite + Monospace](/plugins/vite-monospace)
