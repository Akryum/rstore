# Hooks and recipes

Server-side hooks of [`@rstore/nuxt-drizzle`](../nuxt-drizzle.md) run code before or after the generated API handles an action. Use them for permissions, query restrictions and side effects.

## Hooks {#hooks}

Register global hooks for all collections with `rstoreDrizzleHooks.hook()`, or hooks for one table with `hooksForTable()` (recommended). Put the registration in a Nitro plugin in `server/plugins`, so it runs once when the server starts.

| Hook | Runs |
| --- | --- |
| `index.get.before` / `index.get.after` | Around fetching a list of items. |
| `index.post.before` / `index.post.after` | Around creating an item. |
| `item.get.before` / `item.get.after` | Around fetching one item. |
| `item.patch.before` / `item.patch.after` | Around updating one item. `after` also receives `previousRecord`. |
| `item.delete.before` / `item.delete.after` | Around deleting one item. |
| `realtime.authorize` | Once, when a client subscribes. Call `reject(reason?)` to refuse the subscription. Not re-run while the subscription is active. |
| `realtime.filter` | For every realtime update frame matching a subscription of the peer. Call `reject()` to suppress it for that peer, or `narrowRecord()` to deliver a column subset, see [Narrowing a frame per peer](./realtime.md#narrowing-a-frame-per-peer). |

`index.get.after` also receives `requestedCacheScope`, `confirmCompleteScope` and `confirmLocalCreatePlacement`, see [Complete scopes and local create placement](./scopes-and-create-placement.md).

Throwing an error in a `before` hook aborts the action and returns the error to the client. Hooks run per operation inside a [batch](../nuxt-drizzle.md#batching), and an error keeps its HTTP status there.

Common payload fields: `event` (the H3 event), `collection` (name), `meta` (object shared between hooks of the same request), `params`, `query` and `body`. `before` hooks add `transformQuery(q => ...)`, whose builder has `where(condition)` and `extras(extras)`. `after` hooks add `result` and `setResult(result)`. Item hooks add `key`.

```ts
import * as tables from 'path-to-your-drizzle-schema'

export default defineNitroPlugin(() => {
  hooksForTable(tables.todos, {
    'index.get.before': async ({ collection, query, params }) => {
      console.log('index.get.before', collection, query, params)
    },
    'item.patch.after': async ({ collection, result }) => {
      console.log('item.patch.after', collection, result.id)
    },
    'realtime.authorize': async ({ peer, subscription, reject }) => {
      if (!(await canSubscribe(peer, subscription)))
        reject('forbidden')
    },
  })
})
```

Global hooks use the same names and receive `collection` to tell tables apart:

```ts
export default defineNitroPlugin(() => {
  rstoreDrizzleHooks.hook('index.post.before', async ({ collection, body }) => {
    console.log('index.post.before', collection, body)
  })
})
```

## Recipe: restrict a table to its owners {#recipe-ownership}

One pattern covers the common permission needs: check on writes, restrict reads, and link a new row to the user. The helper below is parametrized with the table, the column that points to the owner and the way to resolve the current user. Pick the hooks you need.

```ts
// server/plugins/ownership.ts
import type { AnyColumn, Table } from 'drizzle-orm'
import type { H3Event } from 'h3'

/**
 * Restricts a table to rows owned by the current user.
 * @param table Drizzle table to protect.
 * @param ownerColumn Column that holds the owner id.
 * @param getUserId Resolves the current user id, throws a 401 when signed out.
 */
function restrictToOwner<T extends Table>(
  table: T,
  ownerColumn: AnyColumn,
  getUserId: (event: H3Event) => Promise<number>,
) {
  hooksForTable(table, {
    // Reads: add a SQL condition so other users' rows are never returned.
    'index.get.before': async ({ event, transformQuery }) => {
      const userId = await getUserId(event)
      transformQuery(q => q.where(eq(ownerColumn, userId)))
    },

    // Writes: refuse to create rows for somebody else (explicit check, 403).
    'index.post.before': async ({ event, body }) => {
      if (body.ownerId !== await getUserId(event)) {
        throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
      }
    },
  })
}

export default defineNitroPlugin(() => {
  restrictToOwner(tables.projects, tables.projects.ownerId, async (event) => {
    const session = await requireUserSession(event)
    return session.user.id
  })
})
```

Variations:

- **Membership instead of ownership**: replace the `eq()` condition with `inArray(table.id, subquery)` where the subquery selects the ids the user may access (for example through a join table), and run the same subquery in the `index.post.before` check.
- **Side effect after a write**: use an `after` hook, for example `hooksForTable(tables.teams, { 'index.post.after': async ({ event, result }) => { await useDrizzle().insert(tables.teamsToUsers).values({ teamId: result.id, userId: await getUserId(event) }) } })`.
- **Realtime**: `transformQuery` only affects REST reads. Subscribed clients also receive pushed updates, so mirror the rule in `realtime.authorize` (reject subscriptions that could match other users' rows) and `realtime.filter`, see [Realtime](./realtime.md#narrowing-a-frame-per-peer).

See [Allowing tables](../nuxt-drizzle.md#allowing-tables) to restrict which collections are reachable at all.

## See also

- [Nuxt + Drizzle overview](../nuxt-drizzle.md)
- [Realtime](./realtime.md)
- [Plugin hooks](../../guide/plugin/hooks.md), for client-side plugin hooks
