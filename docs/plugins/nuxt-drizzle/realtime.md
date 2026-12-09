# Realtime

Realtime updates for [`@rstore/nuxt-drizzle`](../nuxt-drizzle.md) are delivered over WebSockets and a server-side Pub/Sub. For the generic client concepts (`subscribe`, `liveQuery`, reconnect handling), see [Subscriptions](../../guide/data/live.md). For the wire format, see the [realtime protocol](./realtime-protocol.md).

## Enable realtime {#enable}

Set the `rstoreDrizzle.ws` option in your Nuxt config (all sub-options are in the [configuration reference](./configuration.md#ws)):

```ts
export default defineNuxtConfig({
  modules: [
    '@rstore/nuxt-drizzle',
  ],
  rstoreDrizzle: {
    ws: true,
  },
})
```

Then in your components, you can replace `query` with `liveQuery` (or manually call `subscribe`):

```vue
<script lang="ts" setup>
const store = useStore()

const { data: todos } = await store.todos.liveQuery(q => q.many())
</script>
```

When the websocket reconnects, the runtime plugin re-sends active subscriptions and then triggers `realtimeReconnectEventHook` from `@rstore/vue`. Existing `liveQuery` instances listen to that hook and call `refresh()`, which helps recover updates missed while the client was disconnected.

::: tip External realtime server
By default the client connects to the same Nuxt server that handles the REST API. If you host the WebSocket on a different origin, set [`ws.clientEndpoint`](./configuration.md#ws-clientendpoint) to the absolute URL the browser should connect to.
:::

## Pub/Sub for multiple nodes {#pubsub}

By default the module uses an in-memory Pub/Sub implementation, which is enough for a single-process deployment. For multi-node setups, provide a custom implementation (backed by Redis, NATS, Postgres LISTEN/NOTIFY, …) by calling `setRstoreDrizzlePubSub` in a Nitro plugin:

```ts
// server/plugins/pubsub.ts
import type { RstoreDrizzlePubSub } from '@rstore/nuxt-drizzle/realtime'

export default defineNitroPlugin(() => {
  const pubsub: RstoreDrizzlePubSub = {
    subscribe(channel, callback) {
      // Subscribe to `channel` (currently only `'update'`) using your Pub/Sub
      // implementation and call `callback(payload)` for each message. Return
      // an unsubscribe function.
      return () => {
        // cleanup
      }
    },
    publish(channel, payload) {
      // Publish `payload` to `channel` using your Pub/Sub implementation.
    },
  }
  setRstoreDrizzlePubSub(pubsub)
})
```

::: tip Only one `update` channel
The built-in WebSocket handler publishes exclusively on the `'update'` channel, with a payload matching [`RstoreDrizzleRealtimePayload`](./realtime-protocol.md#server-client-update-messages). A compliant implementation only needs to handle that channel.
:::

## Publishing updates manually {#publishing}

If you run direct Drizzle queries outside the generated rstore endpoints, publish realtime updates manually so `liveQuery` subscribers stay in sync:

```ts
// server/api/todos/bulk-toggle.post.ts
export default defineEventHandler(async () => {
  const db = useDrizzle()

  const updatedTodos = await db
    .update(tables.todos)
    .set({ completed: true })
    .where(eq(tables.todos.completed, false))
    .returning()

  for (const todo of updatedTodos) {
    publishRstoreDrizzleRealtimeUpdate({
      collection: tables.todos, // table or collection name both work
      type: 'updated',
      record: todo,
      // optional: key can be inferred from the record primary key(s)
      // key: todo.id,
    })
  }

  return { updated: updatedTodos.length }
})
```

## Narrowing a frame per peer <Badge text="New in v0.9" /> {#narrowing-a-frame-per-peer}

A published record is serialized once and fanned out to every matching
subscriber, so a table that mixes public and private columns has to choose
between broadcasting the private ones and having no realtime at all. Call
`narrowRecord()` from `realtime.filter` to deliver a column subset to one peer
instead — every other peer still receives the frame as published.

```ts
// server/plugins/realtime-permissions.ts
export default defineNitroPlugin(() => {
  hooksForTable(tables.users, {
    'realtime.filter': async ({ peer, record, narrowRecord }) => {
      const userId = await getPeerUserId(peer)
      if (record.id !== userId) {
        // Everyone may follow a profile; only its owner sees the full row.
        narrowRecord({ id: record.id, username: record.username, avatar: record.avatar })
      }
    },
  })
})
```

Things to know:

- **Keep the primary key columns.** The client derives the cache key from the
  record, and a frame missing it cannot be applied.
- `fieldTimestamps` is narrowed automatically to the keys you kept. Never build
  your own: a stamp left behind for an omitted field is newer than the client's,
  so the per-field merge resolves that field to `undefined` and erases the value
  the peer legitimately holds.
- Narrowing intersects. Keys absent from the published record are dropped, and
  successive calls keep only the columns every handler kept — so two independent
  policies compose to the same result whatever order they ran in. Values come
  from the last call, so a handler may also redact one in place.
- `reject()` still wins, whichever is called first.
- Narrowing runs **after** `where` matching, which is evaluated against the full
  record. A subscription filtering on a column you narrow away therefore still
  receives the frame — and "did a frame arrive" leaks whether the filter
  matched. Reject those subscriptions in `realtime.authorize`, where
  `subscription.where` is available.

## See also

- [Realtime protocol](./realtime-protocol.md), including a standalone server example
- [Hooks and recipes](./hooks-recipes.md#hooks), for `realtime.authorize` and `realtime.filter`
- [Subscriptions guide](../../guide/data/live.md)
- [Configuration: `ws`](./configuration.md#ws)
