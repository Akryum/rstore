# Vite + Drizzle {#vite-drizzle}

`@rstore/drizzle` is the framework-agnostic Drizzle integration that [`@rstore/nuxt-drizzle`](./nuxt-drizzle.md) is built on. Use it in a plain Vite/Vue app with any Node server: the Vite plugin generates the collections and the client plugin from your Drizzle schema, and the server handlers expose the matching REST and realtime API.

Querying, filtering, relations, [hooks](./nuxt-drizzle/hooks-recipes.md) and the [realtime protocol](./nuxt-drizzle/realtime-protocol.md) behave exactly as in the Nuxt integration.

## Install {#install}

::: code-group

```sh [npm]
npm install @rstore/vue @rstore/drizzle drizzle-orm
```

```sh [pnpm]
pnpm add @rstore/vue @rstore/drizzle drizzle-orm
```

:::

## Client setup {#client-setup}

Register the Vite plugin. It loads your `drizzle.config.ts` (the `schema` must be a single file path) and derives one collection per exported table.

```ts [vite.config.ts]
import { rstoreDrizzle } from '@rstore/drizzle/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    rstoreDrizzle({
      apiPath: '/api/rstore',
    }),
  ],
})
```

Then create the store with the generated schema and plugin:

```ts [main.ts]
import { createStore, RstorePlugin } from '@rstore/vue'
import { drizzlePlugin, schema } from 'virtual:rstore-drizzle'
import { createApp } from 'vue'
import App from './App.vue'

const store = await createStore({
  schema,
  plugins: [drizzlePlugin],
})

const app = createApp(App)
app.use(RstorePlugin, { store })
app.mount('#app')
```

The plugin writes `rstore-drizzle.d.ts` in the Vite root so the virtual modules and the collection item types (inferred from your tables) resolve in TypeScript. Use `dts: false` to disable it, or a path to write it elsewhere.

To type `useStore()` from the generated schema, augment it once:

```ts [src/rstore.d.ts]
import type { VueStore } from '@rstore/vue'
import type { schema } from 'virtual:rstore-drizzle'

declare module '@rstore/vue' {
  export function useStore(): VueStore<typeof schema>
}
```

## Server setup {#server-setup}

The server side is served by [h3](https://h3.unjs.io). Hand your schema and database to `createDrizzleServer`, then mount the router under the client's `apiPath`.

```ts [server.ts]
import { createServer } from 'node:http'
import { createDrizzleServer, createRstoreDrizzleRouter } from '@rstore/drizzle/server'
import { drizzle } from 'drizzle-orm/libsql'
import { createApp, toNodeListener } from 'h3'
import * as schema from './schema'

// `schema` must be passed to drizzle() for the relational query API.
const db = drizzle({ schema, connection: 'file:app.sqlite' })

await createDrizzleServer({
  schema,
  dialect: 'sqlite',
  useDrizzle: () => db,
})

const app = createApp()
app.use('/api/rstore', createRstoreDrizzleRouter().handler)

createServer(toNodeListener(app)).listen(3000)
```

`createDrizzleServer` must complete before the first request. The server exposes every exported table: restrict it with [`allowTables`](./nuxt-drizzle.md#allowing-tables) and cap query sizes with `queryLimits` (see [Server API](#server-api)).

## Realtime {#realtime}

Enable the realtime plugin on the client with `ws: true`. The Vite plugin then also exports `drizzleRealtimePlugin`; add it to `createStore({ plugins })` next to `drizzlePlugin`.

```ts [vite.config.ts]
rstoreDrizzle({
  ws: { clientEndpoint: 'ws://localhost:3000/api/rstore-realtime/ws' },
})
```

On the server, publish REST mutations to subscribed peers with `installRstoreDrizzleRealtimePublishing()` and serve `rstoreDrizzleWebSocketHooks` with any [crossws](https://crossws.unjs.io) adapter.

::: warning
Install `crossws` in your server project yourself (`npm install crossws`). `@rstore/drizzle` depends on it internally, but your package manager may not expose it to your code.
:::

```ts [server.ts]
import {
  installRstoreDrizzleRealtimePublishing,
  rstoreDrizzleWebSocketHooks,
} from '@rstore/drizzle/server'
import nodeAdapter from 'crossws/adapters/node'

installRstoreDrizzleRealtimePublishing()

const ws = nodeAdapter({ hooks: rstoreDrizzleWebSocketHooks })
server.on('upgrade', (request, socket, head) => {
  if (request.url === '/api/rstore-realtime/ws') {
    ws.handleUpgrade(request, socket, head)
  }
})
```

The in-memory pub/sub is single-process. For several nodes, swap it with `setPubSub()`; see [Realtime](./nuxt-drizzle/realtime.md).

## Virtual modules {#virtual-modules}

- `virtual:rstore-drizzle`: re-exports `schema`, `drizzlePlugin` and, with `ws`, `drizzleRealtimePlugin`.
- `virtual:rstore-drizzle/schema`: the generated rstore schema.
- `virtual:rstore-drizzle/plugin`: the configured client plugins.

## Vite options {#options}

All options are optional.

| Option | Default | Description |
| --- | --- | --- |
| `drizzleConfigPath` | `'drizzle.config.ts'` | Drizzle config, relative to the Vite root. |
| `apiPath` | `'/api/rstore'` | Path the server router is mounted on. |
| `scopeId` | `'rstore-drizzle'` | Scope id of the collections and plugins. |
| `cacheScopeFields` | `{}` | See [scopes and create placement](./nuxt-drizzle/scopes-and-create-placement.md). |
| `ws` | `false` | `true` or `{ clientEndpoint, heartbeatInterval, autoReconnect }`. |
| `dts` | `'rstore-drizzle.d.ts'` | Declaration file path, or `false`. |

## Package entries {#entries}

| Entry | Content |
| --- | --- |
| `@rstore/drizzle` | `createDrizzlePlugin`, `createDrizzleRealtimePlugin`, `createDrizzleOfflinePlugin`, the `where` builders and `filterWhere`. |
| `@rstore/drizzle/vite` | `rstoreDrizzle` Vite plugin. |
| `@rstore/drizzle/server` | Server API, see below. |
| `@rstore/drizzle/schema` | Build-time schema codegen, shared by the Vite plugin and the Nuxt module. |
| `@rstore/drizzle/realtime` | Dependency-free [realtime protocol](./nuxt-drizzle/realtime-protocol.md) types and helpers. |

Without Vite, call `createDrizzlePlugin({ dialect, apiPath, scopeId })` yourself and define the collections by hand.

## Server API {#server-api}

### createDrizzleServer() {#createdrizzleserver}

Derives collections and relations from a Drizzle schema and registers them as the server config.

- **Type** `(options: { schema, dialect, useDrizzle, queryLimits? }) => Promise<void>`
- **Details** `schema` is the module namespace of your schema file. `useDrizzle` is called for every operation, so it can return a per-request connection. `queryLimits` overrides `maxLimit`, `maxKeys`, `maxIncludeDepth` and `maxBatchSize`; see [`queryLimits`](./nuxt-drizzle/configuration.md#querylimits).

### configureDrizzleServer() {#configuredrizzleserver}

Registers pre-computed server metadata (`tables`, `collectionMetas`, `collectionRelations`, `dialect`, `useDrizzle`, `queryLimits`). `createDrizzleServer` calls it; use it directly when you generate the metadata at build time, as the Nuxt module does.

### createRstoreDrizzleRouter() {#createrstoredrizzlerouter}

Returns an h3 router serving `POST /_batch`, `GET|POST /:collection` and `GET|PATCH|DELETE /:collection/:key`. The individual handlers (`findManyHandler`, `createHandler`, `batchHandler`, ...) are exported to mount on another router.

### Hooks, access control and realtime publishing {#hooks}

`rstoreDrizzleHooks`, `hooksForTable()`, `allowTables()` and `publishRstoreDrizzleRealtimeUpdate()` are exported from `@rstore/drizzle/server` and behave as documented for [Nuxt + Drizzle](./nuxt-drizzle/hooks-recipes.md). Hook payloads carry the h3 `event`.

## See also {#see-also}

- [Vite + Drizzle playground](https://github.com/Akryum/rstore/tree/main/packages/playground-drizzle-vite): h3 + crossws + libsql server with a Vite client
- [Nuxt + Drizzle](./nuxt-drizzle.md)
- [Hooks and recipes](./nuxt-drizzle/hooks-recipes.md)
- [Realtime](./nuxt-drizzle/realtime.md)
- [Querying data](../guide/data/query.md)
