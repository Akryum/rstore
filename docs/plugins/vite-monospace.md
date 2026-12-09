# Vite + Monospace {#vite-monospace}

`@rstore/vite-monospace` generates rstore collections and a Monospace REST plugin in a plain Vite/Vue app. Querying, mutations, relations and options are shared with the Nuxt integration: see the [Monospace connector](/plugins/monospace/).

## Install {#install}

::: code-group

```sh [npm]
npm install @rstore/vue @rstore/monospace @rstore/vite-monospace
```

```sh [pnpm]
pnpm add @rstore/vue @rstore/monospace @rstore/vite-monospace
```

:::

## Setup {#setup}

Register the Vite plugin. All options are listed in [Options](/plugins/monospace/#options); to generate from local files, see [Offline schema generation](/plugins/monospace/offline-schema).

```ts [vite.config.ts]
import { rstoreMonospace } from '@rstore/vite-monospace'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    rstoreMonospace({
      url: 'https://your-monospace-instance.com',
      workspace: 'your-workspace',
      schemaApiKey: process.env.MONOSPACE_API_KEY,
    }),
  ],
})
```

Then create the store with the generated schema and plugin:

```ts [main.ts]
import { createStore, RstorePlugin } from '@rstore/vue'
import { monospacePlugin, schema } from 'virtual:rstore-monospace'
import { createApp } from 'vue'
import App from './App.vue'

const store = await createStore({
  schema,
  plugins: [monospacePlugin],
})

const app = createApp(App)
app.use(RstorePlugin, { store })
app.mount('#app')
```

`url` and `workspace` are required for both schema loading and the runtime plugin. The plugin throws when one is missing.

## Virtual modules {#virtual-modules}

- `virtual:rstore-monospace`: re-exports `schema`, `monospace` and `monospacePlugin`.
- `virtual:rstore-monospace/schema`: the generated rstore schema.
- `virtual:rstore-monospace/plugin`: the Monospace REST client (`monospace`) and the rstore plugin (`monospacePlugin`).

The plugin writes `rstore-monospace.d.ts` in the Vite root so TypeScript resolves the modules and the typed collections and relations. Use `dts: false` to disable it, or a string path to write it elsewhere (for example `dts: 'src/rstore-monospace.d.ts'`).

## Usage {#usage}

```ts
const todos = await store.Todos.findMany({
  fields: ['id', 'title', 'completed'],
  filter: {
    completed: { _eq: false },
  },
  limit: 20,
})
```

## Extension points {#hooks}

Add your own rstore plugin next to `monospacePlugin` in `createStore({ plugins })`; see [plugin ordering](/guide/plugin/setup) and [hooks](/guide/plugin/hooks).

## See also {#see-also}

- [Monospace connector](/plugins/monospace/)
- [Monospace relations](/plugins/monospace/relations)
- [Nuxt + Monospace](/plugins/nuxt-monospace)
