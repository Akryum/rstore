# Vite + Directus {#vite-directus}

`@rstore/vite-directus` generates rstore collections and a Directus plugin in a plain Vite/Vue app. Queries, cache filtering, schema generation and options are shared with the Nuxt integration: see the [Directus connector](/plugins/directus/).

## Install {#install}

::: code-group

```sh [npm]
npm install @rstore/vue @rstore/directus @rstore/vite-directus
```

```sh [pnpm]
pnpm add @rstore/vue @rstore/directus @rstore/vite-directus
```

:::

## Setup {#setup}

[Create an admin token](/plugins/directus/#admin-token), then register the Vite plugin. See [Options](/plugins/directus/#options).

```ts [vite.config.ts]
import { rstoreDirectus } from '@rstore/vite-directus'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    rstoreDirectus({
      url: 'https://your-directus-instance.com',
      adminToken: process.env.DIRECTUS_TOKEN,
    }),
  ],
})
```

Create the store with the generated schema and plugin:

```ts [main.ts]
import { createStore, RstorePlugin } from '@rstore/vue'
import { directusPlugin, schema } from 'virtual:rstore-directus'
import { createApp } from 'vue'
import App from './App.vue'

const store = await createStore({
  schema,
  plugins: [directusPlugin],
})

const app = createApp(App)
app.use(RstorePlugin, { store })
app.mount('#app')
```

The plugin throws when `url` or `adminToken` is missing.

## Virtual modules {#virtual-modules}

- `virtual:rstore-directus`: re-exports `schema`, `directus` and `directusPlugin`.
- `virtual:rstore-directus/schema`: the typed generated rstore schema.
- `virtual:rstore-directus/plugin`: the Directus SDK client (`directus`) and the rstore plugin (`directusPlugin`).

The plugin writes `rstore-directus.d.ts` in the Vite root so TypeScript resolves the modules. Use `dts: false` to disable it, or a string path to write it elsewhere (for example `dts: 'src/rstore-directus.d.ts'`).

## Usage {#usage}

```ts
const todos = await store.Todos.findMany({
  filter: { completed: { _eq: false } },
  fields: ['id', 'title', 'completed'],
  sort: ['-date_created'],
  limit: 20,
})
```

## Extension points {#hooks}

Add your own rstore plugin next to `directusPlugin` in `createStore({ plugins })`; see [plugin ordering](/guide/plugin/setup) and [hooks](/guide/plugin/hooks).

## See also {#see-also}

- [Directus connector](/plugins/directus/)
- [Nuxt + Directus](/plugins/nuxt-directus)
