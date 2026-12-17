# Nuxt + Drizzle

[Online Demo](https://pokemon.akryum.dev) ([source code](https://github.com/Akryum/rstore-pokemon))

[Codesandbox](https://codesandbox.io/p/devbox/wonderful-sun-s4cgl6)

In case you are using [Drizzle](https://orm.drizzle.team), you can install the `@rstore/nuxt-drizzle` module instead of `@rstore/nuxt` to automatically generate the collections and plugins from your drizzle schema.

The module automatically:

- loads the Drizzle schema from your `drizzle.config.ts` (see [`drizzleConfigPath`](./nuxt-drizzle/configuration.md#drizzleconfigpath)),
- generates a collection per exported table, with relations and types,
- generates a REST API under `/api/rstore` for the CRUD operations (see [`apiPath`](./nuxt-drizzle/configuration.md#apipath)),
- generates the plugin that handles queries and mutations,
- optionally adds [realtime updates](./nuxt-drizzle/realtime.md), [offline mode](#offline-mode) and [batching](#batching).

::: info Not using Nuxt?
The module is a thin layer over [`@rstore/drizzle`](./drizzle.md), which provides the same client plugin, server handlers and a Vite plugin for plain Vue apps.
:::

::: info Prerequisites
Before enabling this module, make sure your app already has:

- a valid `drizzle.config.ts`
- an exported Drizzle schema file
- a `useDrizzle()` server utility (or custom import configured with `rstoreDrizzle.drizzleImport`)
:::

## Setup {#setup}

```sh
npm i @rstore/nuxt-drizzle drizzle-orm drizzle-kit
```

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: [
    '@rstore/nuxt-drizzle',
  ],
})
```

Install a DB driver and [setup drizzle with a schema](https://orm.drizzle.team/docs/sql-schema-declaration).

The module imports `useDrizzle` from `~~/server/utils/drizzle` by default. It must return a Drizzle instance:

```ts
// server/utils/drizzle.ts

import { drizzle } from 'drizzle-orm/libsql'

let drizzleInstance: ReturnType<typeof drizzle> | null = null

export function useDrizzle() {
  drizzleInstance ??= drizzle({
    connection: { url: useRuntimeConfig().dbUrl },
    casing: 'snake_case',
  })
  return drizzleInstance
}
```

Use [`drizzleImport`](./nuxt-drizzle/configuration.md#drizzleimport) to import it from somewhere else.

Example Drizzle schema:

```ts
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const todos = sqliteTable('todos', {
  id: integer().primaryKey({ autoIncrement: true }),
  title: text().notNull(),
  completed: integer().notNull().$defaultFn(() => 0),
  createdAt: integer({ mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer({ mode: 'timestamp' }),
})
```

Example Drizzle config:

```ts
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'sqlite',
  schema: './server/database/schema.ts',
  out: './server/database/migrations',
  casing: 'snake_case',
})
```

## Usage {#usage}

You can use the store in your components without any additional configuration:

```vue
<script setup>
const store = useStore()

const { data: todos } = await store.todos.query(q => q.many())
</script>

<template>
  <pre>{{ todos }}</pre>
</template>
```

::: tip Collection Names
Collection names are inferred from exported variable names in your Drizzle schema, **not** table names.
:::

::: tip
You can use [Nitro middleware](https://nitro.build/guide/routing#middleware) to add API authentication, for example in `server/middleware/auth.ts`.
:::

## Filtering

You can use the `where` option of any [query](../guide/data/query.md) to filter the results using drizzle's operators such as `eq`, `gt`, `lt`, etc. (which are auto-imported). Since rstore is local-first, it will also compute the where clause on the client side.

The supported operators are defined [here](https://github.com/Akryum/rstore/blob/main/packages/nuxt-drizzle/src/runtime/utils/types.ts#L5) ([drizzle docs](https://orm.drizzle.team/docs/operators)).

```vue
<script lang="ts" setup>
const store = useStore()

const email = ref('')

const { data: users } = await store.users.query(q => q.many({
  where: email.value ? eq('email', email.value) : undefined,
}))
</script>
```

::: info
Please note that only simple filters are supported - you can't do joins or subqueries inside `where`.
:::

## Relations

You can use the `include` option to include related collections in the query. [Learn more here](../guide/schema/relations.md).

```vue
<script lang="ts" setup>
const store = useStore()

const { data: users } = await store.users.query(q => q.many({
  include: {
    posts: true,
  },
}))
</script>
```

You can also pass relation-level query options (`where`, `orderBy`, `columns`, `limit`) and nested includes:

```vue
<script lang="ts" setup>
const store = useStore()

const { data: users } = await store.users.query(q => q.many({
  include: {
    posts: {
      where: eq('published', true),
      orderBy: ['createdAt.desc'],
      limit: 5,
      columns: {
        id: true,
        title: true,
      },
      include: {
        comments: {
          where: eq('approved', true),
          limit: 3,
        },
      },
    },
  },
}))
</script>
```

The legacy nested map shape is still supported (`include: { posts: { comments: true } }`).

::: info
`params.with` is still available as a low-level Drizzle override. If both `include` and `params.with` are set, `params.with` takes precedence.
:::

## Allowing tables

By default, all tables in your Drizzle schema are exposed through the API. You can restrict the tables that are exposed by using the `allowTables` function.

::: tip
Put this code in a Nitro plugin in `server/plugins` so it's executed once when the server starts.
:::

```ts
import * as tables from 'path-to-your-drizzle-schema'

export default defineNitroPlugin(() => {
  allowTables([
    tables.todos,
  ])
})
```

Any table that is not explicitly listed will throw on all API endpoints with the error `Collection "<name>" is not allowed.`. `allowTables` can be called multiple times, and the allowed tables will be merged.

::: warning Maintenance
Once `allowTables` has been called at least once, the allow-list is active for the rest of the server's lifetime. Every new Drizzle table you later add to the schema must be registered here too — otherwise its generated endpoints will throw at runtime with `Collection "<name>" is not allowed.`. There is no opt-out: you cannot revert to the "all tables exposed" default once the allow-list has been initialized.
:::

## Realtime updates <Badge text="New in v0.8" /> {#realtime-updates}

Set `rstoreDrizzle.ws: true` and use `liveQuery` instead of `query` in components. The module provides the WebSocket handler, an in-memory Pub/Sub (replaceable for multi-node setups), publishing helpers, and per-peer permission hooks.

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    ws: true,
  },
})
```

See [Realtime](./nuxt-drizzle/realtime.md) for setup, the [`ws` options](./nuxt-drizzle/configuration.md#ws), and the [wire protocol](./nuxt-drizzle/realtime-protocol.md) for custom servers.

## Offline mode <Badge text="New in v0.8" /> {#offline-mode}

Set `rstoreDrizzle.offline: true` to add the `@rstore/offline` plugin and a Drizzle sync plugin that pulls rows changed since the last sync (by `updatedAt`) and detects deletions.

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    offline: {
      filterCollection: collection => collection.name.startsWith('offline'),
    },
  },
})
```

Options are in the [configuration reference](./nuxt-drizzle/configuration.md#offline). Queueing, replay and sync behavior are described in the [offline guide](../guide/data/offline.md).

### Duplicate create replays <Badge text="New in v0.9" /> {#duplicate-create-replays}

A `POST` targeting a row whose primary key already exists responds with `409 Conflict` (`Item already exists in collection <name>`) instead of letting the database constraint surface as a `500`.

This matters for offline replay: the queue [drops a permanent `4xx` but retries every `5xx` forever](../guide/data/offline.md#replay-failures), so a create whose first attempt committed but whose response was lost would otherwise be retried forever against the primary key constraint, as a `500`. You don't need your own existence check in an `index.post.before` hook.

The check only runs after the insert fails, so a successful create costs no extra query. It covers primary keys only: a collision on another unique index still surfaces as the driver error.

## Batching <Badge text="New in v0.9" /> {#batching}

The module supports rstore's [batching](../guide/data/batching.md) layer. When batching is enabled on the store, eligible operations from the same tick are folded into one request to the generated `POST {apiPath}/_batch` endpoint. The server dispatches each operation in parallel and returns per-operation results, so one failing operation never blocks its siblings. A request is limited to [`queryLimits.maxBatchSize`](./nuxt-drizzle/configuration.md#querylimits) operations (100 by default).

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt', '@rstore/nuxt-drizzle'],
  rstore: {
    store: {
      batching: true, // or an options object, see the batching guide
    },
  },
})
```

Server hooks (`item.get.before`, `index.post.before`, etc.) still fire per operation, and an error thrown with `createError` carries its HTTP status back to the client, batched or not.

## Hooks {#hooks}

Run code on the server before or after the generated endpoints with `hooksForTable()` in a Nitro plugin, for permissions, query restrictions and side effects.

```ts
export default defineNitroPlugin(() => {
  hooksForTable(tables.todos, {
    'index.get.before': async ({ event, transformQuery }) => {
      const session = await requireUserSession(event)
      transformQuery(q => q.where(eq(tables.todos.ownerId, session.user.id)))
    },
  })
})
```

See [Hooks and recipes](./nuxt-drizzle/hooks-recipes.md) for the list of hooks and a permission recipe.

## Configuration {#configuration}

All options live under `rstoreDrizzle` in `nuxt.config.ts`: `apiPath`, `drizzleConfigPath`, `drizzleImport`, `scopeId`, `queryLimits`, `cacheScopeFields`, `ws` and `offline`. See the [configuration reference](./nuxt-drizzle/configuration.md). Notably, [`queryLimits`](./nuxt-drizzle/configuration.md#querylimits) caps list sizes, `keys`, `include` depth and batch size on the generated API.

## See also {#see-also}

- [Vite + Drizzle](./drizzle.md) (`@rstore/drizzle`)
- [Configuration reference](./nuxt-drizzle/configuration.md)
- [Realtime](./nuxt-drizzle/realtime.md) and [realtime protocol](./nuxt-drizzle/realtime-protocol.md)
- [Hooks and recipes](./nuxt-drizzle/hooks-recipes.md)
- [Complete scopes and local create placement](./nuxt-drizzle/scopes-and-create-placement.md)
- [Querying data](../guide/data/query.md), [Offline](../guide/data/offline.md), [Batching](../guide/data/batching.md)
