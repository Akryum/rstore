# Offline <Badge text="New in v0.8" />

Use `@rstore/offline` to make your app resilient when the network is unavailable.

The plugin provides:

- persisted local cache state
- queued mutations that are replayed when connectivity returns

```sh
pnpm i @rstore/offline
```

## Setup {#setup}

### 1. Register the offline plugin

```ts
import { createOfflinePlugin } from '@rstore/offline'
import { createStore } from '@rstore/vue'

const offlinePlugin = createOfflinePlugin({
  dbName: 'my-app-offline',
  version: 1,
})

const store = await createStore({
  schema,
  plugins: [
    offlinePlugin,
    remoteApiPlugin,
  ],
})
```

The plugin only runs in the browser. It does nothing during SSR.

### Options {#options}

| Option | Type | Default | Description |
| ------ | ---- | ------- | ----------- |
| `filterCollection` | `(collection) => boolean` | all collections | Return `false` to exclude a collection from persistence, queueing and sync. |
| `dbName` | `string` | `'rstore-offline'` | Prefix of the IndexedDB databases used for the local mirror and the queue. |
| `version` | `number \| string` | none | Storage version. When it differs from the stored one, the local mirror and pull cursors of included collections are cleared. |
| `clearQueueOnVersionChange` | `boolean` | `false` | Also drop queued mutations when `version` changes. By default they are kept and replayed as-is, with a console warning. |
| `reconnect` | `boolean` | `true` | Register the browser `online` listener that triggers a sync (debounced by 1 second). Set to `false` to call `triggerOfflineSync(store)` yourself. |
| `syncCollectionTimeout` | `number` (ms) | disabled | Reject a per-collection pull whose `syncCollection` hook does not finish in time. |

Storage and serialization are not configurable. Use `useOfflineStorage(dbName)` to read or clear the queue, mirrors and pull cursors programmatically.

### 2. Implement collection synchronization {#sync-collection}

You must provide your own sync strategy using the `syncCollection` hook. A common approach is:

1. Compare locally stored keys with keys that still exist on the backend.
2. Delete missing local items.
3. Fetch changed/new records since the last sync timestamp.
4. Write those records into the local cache.

```ts
// Vue: definePlugin from '@rstore/vue'
// Nuxt: defineRstorePlugin in app/rstore/plugins/my-offline-plugin.ts, guarded with import.meta.client
import { definePlugin } from '@rstore/vue'

export default definePlugin({
  name: 'my-offline-plugin',
  category: 'local',
  setup({ hook }) {
    if (typeof window === 'undefined')
      return

    hook('syncCollection', async ({ store, collection, lastUpdatedAt, loadedItems, storeItems, deleteItems }) => {
      const collectionApi = store.$collection(collection.name)
      if (!collectionApi) {
        throw new Error(`Collection ${collection.name} not found in store`)
      }

      // Check for deleted items
      const loadedKeys = loadedItems().map(item => collection.getKey(item)!)
      const existingItems = await collectionApi.findMany({
        params: {
          // Ask the backend which of these keys still exist.
          // Return only primary keys to keep the response small.
          keys: loadedKeys,
        },
        fetchPolicy: 'no-cache',
      })

      // Determine which locally cached items were deleted remotely
      const existingKeys = new Set(existingItems.map(item => collection.getKey(item)!))
      deleteItems(loadedKeys.filter(key => !existingKeys.has(key)))

      // Fetch updated or newly created records since last sync
      const items = await collectionApi.findMany({
        params: {
          // Example shape, adapt to your backend
          filter: {
            updatedAt: {
              gte: (lastUpdatedAt ?? new Date(0)).toISOString(),
            },
          },
        },
        fetchPolicy: 'no-cache',
      })

      storeItems(items.map(item => item.$raw()))
    })
  },
})
```

The hook payload also has `skipCursor()`: call it to keep the existing pull cursor after a successful no-op pull.

::: tip
You don't have to use the store APIs to fetch data from your backend. You can use any HTTP client or data fetching library of your choice.
:::

### Sync order {#sync-order}

Each sync (`store.$sync()`, the reconnect listener or `triggerOfflineSync(store)`) first replays the queued mutations, then loads the local mirror into the cache and runs `syncCollection` for every included collection. Replaying first prevents the pull from deleting items that were created offline and not yet sent. Overlapping syncs share the in-flight run.

## Requirements for reliable sync

For a robust offline experience, each collection should have:

- a stable key (`id`, `_id`, or custom `getKey`)
- a server field usable for incremental sync (for example `updatedAt` or monotonically increasing revision)
- idempotent mutation endpoints, so replayed requests are safe
- server responses that return canonical item data after create/update

## Mutations {#mutations}

While offline, `create`, `update`, `delete` and their `*Many` variants are queued in IndexedDB, applied optimistically to the local mirror, and replayed oldest first when a sync runs. Queued mutations survive reloads. Item mutations are marked with `meta.mutationStatus = 'queued'`.

A queued create needs a key before it is sent: give offline creates a stable client key (for example a UUID). Without one, the plugin warns and does not queue it, so the create is sent immediately. If the server returns a different key, the local row is replaced by the canonical one.

Conflicts are application-specific. If multiple clients can edit the same records, implement conflict strategy on the backend (for example last-write-wins, merge rules, or version checks) and return canonical records so rstore can converge correctly.

### Pending creates in exact lists {#pending-creates}

When a create carries a placement into an exact list page (explicit `createPlacement` or connector-inferred `localMembership: 'auto'`, see [mutations](./mutation.md)), the offline plugin stores the resolved placement with the queued create. After a reload, the pending rows reappear in those lists before any network request, even if the server page is unavailable. They do not mark the page as complete. When the create is acknowledged, the list adopts server membership and order. If the replay is permanently rejected, the optimistic row, its list placement and its local mirror entry are removed.

### Replay failures {#replay-failures}

Each queued operation is replayed in order. One that fails is logged and the plugin moves on to the next; what happens to the failed one depends on the HTTP status (`statusCode`, `status` or `response.status` of the error):

| Status | Behavior |
| ------ | -------- |
| `4xx`, except `401`, `408` and `429` | Dropped from the queue |
| `401`, `408`, `429` | Kept: a token refresh or a later retry may fix it |
| `5xx`, network errors, no status at all | Kept and retried on every sync, with no retry limit |

Because kept operations are retried on every sync indefinitely, an operation the server will never accept with a `5xx` is never cleared and fails again on each sync, and operations queued after it still run even if they depend on it. The same applies when the browser is offline during replay: every operation fails and is kept.

This is what "idempotent mutation endpoints" means in practice. The common case is a create whose request reached the server and committed, but whose response was lost (the page was closed mid-replay, or two tabs replayed the same queue). On replay the row already exists, and if the backend lets the primary key constraint surface as a `500` the operation is retried forever. **Answer a duplicate create with `409`** so it is dropped and the queue converges.

The [Nuxt Drizzle plugin](../../plugins/nuxt-drizzle.md#duplicate-create-replays) does this for you.

## Managing local storage {#storage}

`useOfflineStorage(dbName = 'rstore-offline')` returns `readQueue()`, `clearQueue()`, `clearCollections(names)`, `clearMetadata(names)` and `dispose()`. Use it to inspect stuck operations or reset local data, for example on logout.

## See also

- [Mutations](./mutation.md) for create placement.
- [Cache](./cache.md) for the local cache the mirror feeds.
