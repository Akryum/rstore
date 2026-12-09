# Configuration

All options of [`@rstore/nuxt-drizzle`](../nuxt-drizzle.md) live under the `rstoreDrizzle` key in `nuxt.config.ts`.

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    // options go here
  },
})
```

## Options overview {#options}

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| [`apiPath`](#apipath) | `string` | `'/api/rstore'` | Base path of the generated REST and batch API routes. |
| [`drizzleConfigPath`](#drizzleconfigpath) | `string` | `'drizzle.config.ts'` | Path to the Drizzle Kit config, relative to the project root. |
| [`drizzleImport`](#drizzleimport) | `{ name: string, from: string }` | `{ name: 'useDrizzle', from: '~~/server/utils/drizzle' }` | Server import that returns the Drizzle instance. |
| [`scopeId`](#scopeid) | `string` | `'rstore-drizzle'` | Scope id shared by the generated collections and plugins. |
| [`queryLimits`](#querylimits) | `object` | see [below](#querylimits) | Bounds enforced on client-supplied queries. |
| [`cacheScopeFields`](#cachescopefields) | `Record<string, string>` | `undefined` | Indexed field per collection eligible for complete scopes. |
| [`ws`](#ws) | `boolean \| object` | `false` | Enables WebSocket realtime updates. |
| [`offline`](#offline) | `boolean \| object` | `false` | Enables the offline plugin and the Drizzle sync plugin. |

## apiPath

Base path of the generated REST API. The generated endpoints are:

- `GET    {apiPath}/:collection`: list items
- `POST   {apiPath}/:collection`: create item
- `GET    {apiPath}/:collection/:key`: fetch single item
- `PATCH  {apiPath}/:collection/:key`: update item
- `DELETE {apiPath}/:collection/:key`: delete item
- `POST   {apiPath}/_batch`: batched operations (see [Batching](../nuxt-drizzle.md#batching))

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    apiPath: '/api/my-api',
  },
})
```

## drizzleConfigPath

Path to the Drizzle Kit config file. Defaults to `drizzle.config.ts` in the project root.

The module reads the `dialect` and `schema` fields from that config to generate collections, so the path must resolve to a valid Drizzle Kit config at build time. `schema` must be a single file path. When the file does not exist, the module logs a warning and does nothing.

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    drizzleConfigPath: 'config/drizzle.config.ts',
  },
})
```

## drizzleImport

Import used server-side to get the Drizzle instance. Every generated API handler calls it to run queries. By default the module imports `useDrizzle` from `~~/server/utils/drizzle`.

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    drizzleImport: {
      name: 'useDb',
      from: '~~/server/useDb',
    },
  },
})
```

## scopeId

String that links the generated collections to the plugins this module registers (the main Drizzle plugin, plus the realtime and offline plugins when enabled). Plugin hooks only run for collections that have the same `scopeId`, so this module's plugins never handle collections from other sources, such as another connector in the same store. Defaults to `'rstore-drizzle'`. Change it only when you run several instances of the module or need to avoid a clash with another plugin using the same id.

See [Scope ID](../../guide/plugin/setup.md#scope-id) for how scoping works in core.

## queryLimits

Bounds the generated REST and batch API enforces on client-supplied queries. They protect the database from full-table dumps and unbounded fan-out, since the API is reachable by any client that can reach your server. Each bound accepts a positive number, or `false` to disable it (not recommended).

| Option | Default | Effect |
| --- | --- | --- |
| `maxLimit` | `1000` | Applied as the `limit` of a list query when the client sends none, and as a clamp when it asks for more. |
| `maxKeys` | `1000` | Maximum number of `keys` in a list request. Larger requests fail with `400` (`Too many keys`). |
| `maxIncludeDepth` | `5` | Maximum nesting depth of the `include` tree. Deeper trees fail with an error. |
| `maxBatchSize` | `100` | Maximum number of operations in one `_batch` request. Larger requests fail with `400` (`Too many operations in batch`). |

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    queryLimits: {
      maxLimit: 200,
      maxBatchSize: 50,
    },
  },
})
```

::: warning Responses can be capped
Because `maxLimit` is applied silently when the client sends no `limit`, a list query on a table larger than the cap returns only the first rows. Paginate those queries explicitly. The module also withholds [complete scope](./scopes-and-create-placement.md#conditions) attestations for responses that reach the cap.
:::

## cacheScopeFields

Registers one indexed field per collection that can back a **complete scope**: an unpaginated query with an equality filter on that field. Keys are collection names (the exported variable names of your Drizzle schema), values are field names.

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    cacheScopeFields: { lineItems: 'orderId' },
  },
})
```

The option only enables the client side. The server must additionally attest each response in an `index.get.after` hook. See [Complete scopes and local create placement](./scopes-and-create-placement.md).

## ws

Enables realtime updates. Pass `true` to use the defaults, or an object to customize the server route, the client endpoint, the heartbeat and reconnection. See [Realtime](./realtime.md) for usage and [Realtime protocol](./realtime-protocol.md) for the wire format.

| Option | Type | Default |
| --- | --- | --- |
| [`ws.apiPath`](#ws-apipath) | `string` | `'/api/rstore-realtime/ws'` |
| [`ws.clientEndpoint`](#ws-clientendpoint) | `string` | `ws.apiPath` |
| [`ws.heartbeatInterval`](#ws-heartbeatinterval) | `number` | `10000` |
| [`ws.autoReconnect`](#ws-autoreconnect) | `boolean \| { retries?: number, delay?: number }` | `true` |

Enabling `ws` also turns on Nitro's experimental WebSocket support.

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    ws: {
      apiPath: '/api/my-realtime/ws',
      clientEndpoint: 'wss://realtime.example.com/ws',
    },
  },
})
```

### ws.apiPath {#ws-apipath}

Server-side route where the generated WebSocket handler is registered. When `ws.clientEndpoint` is not set, this is also the URL the client connects to.

### ws.clientEndpoint <Badge text="New in v0.9" /> {#ws-clientendpoint}

Fully overrides the URL the client uses to connect to the realtime WebSocket. Useful when the WebSocket server is hosted on a **different origin** (a dedicated realtime service, a separate Nitro deployment, or a non-Nitro backend, see [Running outside Nuxt](./realtime-protocol.md#running-outside-nuxt-nitro)).

Accepted formats:

- absolute URL: `'wss://realtime.example.com/ws'`
- protocol-relative URL: `'//realtime.example.com/ws'`
- same-origin path: `'/ws'`

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    ws: {
      // The server handler is still registered at the default `ws.apiPath`,
      // but the browser connects to the external realtime service.
      clientEndpoint: process.env.NUXT_PUBLIC_RSTORE_WS_ENDPOINT,
    },
  },
})
```

::: warning Same-origin defaults
When `ws.clientEndpoint` is omitted, `@vueuse/core`'s `useWebSocket` resolves the path against the current page origin. If your app is served from a different domain than your API, either set `clientEndpoint` explicitly or use an absolute URL.
:::

### ws.heartbeatInterval <Badge text="New in v0.9" /> {#ws-heartbeatinterval}

Heartbeat interval in milliseconds. The client sends a `ping` text frame at this rate and the server replies with `pong`. Missed replies trigger reconnection via `@vueuse/core`.

### ws.autoReconnect <Badge text="New in v0.9" /> {#ws-autoreconnect}

Auto-reconnect configuration forwarded to `@vueuse/core`'s `useWebSocket`. Pass `true` for its defaults, `false` to disable, or an object to tune retries and delay.

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    ws: {
      heartbeatInterval: 5000,
      autoReconnect: { retries: 10, delay: 2000 },
    },
  },
})
```

## offline

Enables offline support. On top of installing the `@rstore/offline` plugin, the module registers a Drizzle-specific sync plugin that uses the generated REST API (`updatedAt`-based incremental sync with deletion detection) to keep the local cache in sync with the database.

Pass `true` for the defaults, or an object. The object accepts every option of `createOfflinePlugin` (`filterCollection`, `dbName`, `version`, `clearQueueOnVersionChange`, `reconnect`, `syncCollectionTimeout`, see the [offline guide](../../guide/data/offline.md)) plus:

| Option | Type | Description |
| --- | --- | --- |
| `serializeDateValue` | `(date: Date) => any` | Converts the `lastUpdatedAt` date sent in the sync query's `updatedAt` filter. Use it when your `updatedAt` column is not stored as a JS `Date` (for example a Unix timestamp). |

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    offline: {
      filterCollection: collection => collection.name.startsWith('offline'),
      serializeDateValue: date => date.getTime(),
    },
  },
})
```

::: warning Functions are inlined
The options are written into a generated file, so `filterCollection` and `serializeDateValue` are serialized with `toString()`. They must be self-contained and cannot reference variables from `nuxt.config.ts`.
:::

Sync requires an `updatedAt` column on the synced tables, see [Requirements for reliable sync](../../guide/data/offline.md#requirements-for-reliable-sync).

## See also

- [Nuxt + Drizzle overview](../nuxt-drizzle.md)
- [Realtime](./realtime.md)
- [Complete scopes and local create placement](./scopes-and-create-placement.md)
