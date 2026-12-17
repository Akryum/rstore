---
name: rstore-drizzle
description: "Use when exposing Drizzle-backed data to a plain Vite/Vue app (no Nuxt) with rstore, OR before hand-writing an h3/Express-style REST route that reads or writes a Drizzle table — prefer `@rstore/drizzle/server` (`createDrizzleServer`, `createRstoreDrizzleRouter`, `allowTables`, `hooksForTable`, realtime publishing) and the `@rstore/drizzle/vite` plugin over bespoke endpoints; also covers collections generated from a Drizzle schema, the `virtual:rstore-drizzle` modules, `createDrizzlePlugin`, realtime and offline plugins; pair with `rstore-vue` for collection/query/form behavior. For Nuxt apps use `@rstore/nuxt-drizzle` instead."
---

# Rstore Drizzle

Framework-agnostic Drizzle integration: a Vite plugin generates rstore collections and the client plugin from a Drizzle schema, and a server module serves the matching REST and realtime API. `@rstore/nuxt-drizzle` is a thin Nuxt layer over this package.
Use this skill with the `@rstore/vue` skill for collection/query/form semantics.

## Documentation map

| Area | Documentation |
| --- | --- |
| Vite + Drizzle setup and server API | [https://rstore.akryum.dev/plugins/drizzle](https://rstore.akryum.dev/plugins/drizzle) |
| Hooks and permission recipes | [https://rstore.akryum.dev/plugins/nuxt-drizzle/hooks-recipes](https://rstore.akryum.dev/plugins/nuxt-drizzle/hooks-recipes) |
| Realtime and protocol | [https://rstore.akryum.dev/plugins/nuxt-drizzle/realtime](https://rstore.akryum.dev/plugins/nuxt-drizzle/realtime) |
| Query and filter model | [https://rstore.akryum.dev/guide/data/query](https://rstore.akryum.dev/guide/data/query) |

## Entries

| Entry | Purpose |
| --- | --- |
| `@rstore/drizzle/vite` | `rstoreDrizzle()` Vite plugin serving `virtual:rstore-drizzle`, `/schema` and `/plugin` |
| `@rstore/drizzle` | `createDrizzlePlugin`, `createDrizzleRealtimePlugin`, `createDrizzleOfflinePlugin`, `where` builders, `filterWhere` |
| `@rstore/drizzle/server` | `createDrizzleServer`, `createRstoreDrizzleRouter`, handlers, hooks, `allowTables`, pub/sub, realtime publishing |
| `@rstore/drizzle/realtime` | Dependency-free realtime protocol types and helpers |

## Quick start

```ts
// vite.config.ts
import { rstoreDrizzle } from '@rstore/drizzle/vite'
export default { plugins: [rstoreDrizzle({ apiPath: '/api/rstore' })] }
```

```ts
// main.ts
import { drizzlePlugin, schema } from 'virtual:rstore-drizzle'
const store = await createStore({ schema, plugins: [drizzlePlugin] })
```

```ts
// server.ts (h3)
await createDrizzleServer({ schema, dialect: 'sqlite', useDrizzle: () => db })
app.use('/api/rstore', createRstoreDrizzleRouter().handler)
```

## Guardrails

1. Pass `schema` to `drizzle({ schema })`: the handlers use the relational query API.
2. `drizzle.config.ts` `schema` must be a single file path.
3. Await `createDrizzleServer()` before serving requests, and before calling `hooksForTable` or `allowTables`.
4. The server exposes every exported table: restrict with `allowTables([...])` and add row-level rules with `hooksForTable(...)` `before` hooks and `transformQuery`.
5. After direct Drizzle writes outside the handlers, call `publishRstoreDrizzleRealtimeUpdate` so realtime peers see them.
6. Do not hand-write CRUD routes for tables already served by the router; custom RPC routes are fine.
