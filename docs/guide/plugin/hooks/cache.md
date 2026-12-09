# Cache hooks

Hooks that run when rstore reads from the [cache](../../data/cache.md), observe writes, layers and evictions, or places local creates in lists. See the [hooks index](../hooks.md) for the list of all hooks.

All cache hooks are dispatched synchronously: rstore does not wait for asynchronous work started in their callbacks.

## Reading from the cache

Before a cache read, rstore calls `beforeCacheReadFirst` or `beforeCacheReadMany`, reads the items, then calls `cacheFilterFirst` or `cacheFilterMany` so a plugin can override what the read returns.

### beforeCacheReadFirst {#beforecachereadfirst}

Called before rstore looks for a single item in the cache, when the fetch policy allows reading the cache.

**Type**

```ts
interface BeforeCacheReadFirstPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  key?: string | number
  findOptions?: FindOptions
  /** Change the marker used to remember this query shape. */
  setMarker: (marker: string | undefined) => void
}
```

**Details**

Markers remember that a given query shape (for example a filtered list) was already fetched. Set the same marker in [`fetchFirst`](./fetch.md#fetchfirst) and here so cached results match fetched ones.

**Example**

```ts
hook('beforeCacheReadFirst', ({ findOptions, setMarker }) => {
  if (findOptions?.params?.tenant) {
    setMarker(`tenant:${findOptions.params.tenant}`)
  }
})
```

**See also**: [`beforeCacheReadMany`](#beforecachereadmany), [`cacheFilterFirst`](#cachefilter).

### beforeCacheReadMany {#beforecachereadmany}

Called before rstore looks for a list of items in the cache, when the fetch policy allows reading the cache.

**Type**

```ts
interface BeforeCacheReadManyPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  key?: string | number
  findOptions?: FindOptions
  /** Change the marker used to remember this query shape. */
  setMarker: (marker: string | undefined) => void
  /** Replace the `filter` function used to read the cache. */
  setFilter: (filter: (item: Item) => boolean) => void
}
```

**Details**

`setFilter` replaces the `filter` function of the find options for this cache read only. Use [`cacheFilterMany`](#cachefilter) to post-process the result instead.

**Example**

```ts
hook('beforeCacheReadMany', ({ findOptions, setFilter }) => {
  if (findOptions?.params?.archived === false) {
    setFilter(item => !item.archivedAt)
  }
})
```

**See also**: [`beforeCacheReadFirst`](#beforecachereadfirst), [`cacheFilterMany`](#cachefilter).

### cacheFilterFirst and cacheFilterMany {#cachefilter}

By default, rstore does not know how to interpret backend-specific query params for cache filtering. That is why you usually pass a `filter` function in the find options. These hooks let a plugin apply a filtering logic automatically, depending on the options used in your project, so the same `filter` option can be used both in the cache and to fetch from the server.

- `cacheFilterFirst` is called when rstore finds a single item in the cache.
- `cacheFilterMany` is called when rstore finds a list of items in the cache.

**Type**

```ts
interface CacheFilterFirstPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  key?: string | number
  findOptions?: FindOptions
  getResult: () => Item | undefined
  setResult: (result: Item | undefined) => void
  /** Read all items of the collection from the cache. */
  readItemsFromCache: (options?: {
    /** `false` skips the `filter` function, or pass your own predicate. */
    applyFilter?: boolean | ((item: Item) => boolean)
  }) => Item[]
}

interface CacheFilterManyPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  findOptions?: FindOptions
  /** Items read from the cache so far. */
  getResult: () => Item[]
  setResult: (result: Item[]) => void
}
```

**Details**

- Neither hook can abort: every callback runs.
- Pair them with [`fetchFirst`](./fetch.md#fetchfirst) / [`fetchMany`](./fetch.md#fetchmany), which should apply the same `filter` option when fetching.

**Example**

In this example `filter` is an object, used both to filter the cache and to fetch from the server.

::: code-group

```ts [Vue]
function matches(item: any, filter: Record<string, unknown>) {
  return Object.entries(filter).every(([key, value]) => item[key] === value)
}

hook('cacheFilterFirst', (payload) => {
  const { filter } = payload.findOptions ?? {}
  if (filter && typeof filter === 'object') {
    payload.setResult(payload.readItemsFromCache().find(item => matches(item, filter)))
  }
})

hook('cacheFilterMany', (payload) => {
  const { filter } = payload.findOptions ?? {}
  if (filter && typeof filter === 'object') {
    payload.setResult(payload.getResult().filter(item => matches(item, filter)))
  }
})

hook('fetchMany', async (payload) => {
  const { filter } = payload.findOptions ?? {}
  if (filter && typeof filter === 'object') {
    const result = await fetch(`/api/${payload.collection.name}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ filter }),
    }).then(r => r.json())
    payload.setResult(result)
  }
})
```

```ts [Nuxt]
function matches(item: any, filter: Record<string, unknown>) {
  return Object.entries(filter).every(([key, value]) => item[key] === value)
}

hook('cacheFilterFirst', (payload) => {
  const { filter } = payload.findOptions ?? {}
  if (filter && typeof filter === 'object') {
    payload.setResult(payload.readItemsFromCache().find(item => matches(item, filter)))
  }
})

hook('cacheFilterMany', (payload) => {
  const { filter } = payload.findOptions ?? {}
  if (filter && typeof filter === 'object') {
    payload.setResult(payload.getResult().filter(item => matches(item, filter)))
  }
})

hook('fetchMany', async (payload) => {
  const { filter } = payload.findOptions ?? {}
  if (filter && typeof filter === 'object') {
    const result = await $fetch(`/api/${payload.collection.name}`, {
      method: 'POST',
      body: { filter },
    })
    payload.setResult(result)
  }
})
```

:::

Queries can then use the `filter` option as an object:

```ts
const email = ref('cat@acme.com')

// Before: a function for the cache, `params` for the server
const { data: user } = store.users.query(q => q.first({
  filter: item => item.email === email.value,
  params: { filter: { email: email.value } },
}))

// After: one object for both
const { data: users } = store.users.query(q => q.many({
  filter: { email: email.value },
}))
```

With TypeScript, augment the `CustomFilterOption` interface to type the `filter` option:

```ts
import type { Collection, CollectionDefaults, StoreSchema } from '@rstore/shared'

declare module '@rstore/vue' {
  export interface CustomFilterOption<
    TCollection extends Collection,
    TCollectionDefaults extends CollectionDefaults,
    TSchema extends StoreSchema,
  > {
    email?: string
  }
}

export {}
```

**See also**: [Queries](../../data/query.md), [`fetchFirst`](./fetch.md#fetchfirst), [`fetchMany`](./fetch.md#fetchmany).

## Cache events

### afterCacheWrite {#aftercachewrite}

Called after the cache writes or deletes items. Use it for side effects such as analytics, logging or external cache invalidation.

**Type**

```ts
interface AfterCacheWritePayload {
  store: Store
  meta: CustomHookMeta
  /** Collection affected. */
  collection: ResolvedCollection
  operation: 'write' | 'delete'
  /** Item key, when applicable. */
  key?: string | number
  /** Written items, when applicable. */
  result?: Item[]
  /** Marker, when the write came from a marker-based query. */
  marker?: string
}
```

**Example**

```ts
hook('afterCacheWrite', ({ collection, operation, key }) => {
  console.log(`cache ${operation}`, collection.name, key)
})
```

**See also**: [Cache](../../data/cache.md#write-items), [`itemGarbageCollect`](#itemgarbagecollect).

### afterCacheReset {#aftercachereset}

Called after the whole cache was cleared or restored from a saved state, for example with `store.$cache.clear()`.

**Type**

```ts
interface AfterCacheResetPayload {
  store: Store
  meta: CustomHookMeta
}
```

**Example**

```ts
hook('afterCacheReset', () => {
  externalCache.clear()
})
```

**See also**: [Cache](../../data/cache.md#clear-cache), [`afterCacheWrite`](#aftercachewrite).

### itemGarbageCollect {#itemgarbagecollect}

Called after an item that no query uses anymore was evicted from the cache.

**Type**

```ts
interface ItemGarbageCollectPayload {
  store: Store
  collection: ResolvedCollection
  key: string | number
  /** The evicted item. */
  item: Item
}
```

**Details**

Items are not evicted while a query still owns them, a cache layer pins them or they are retained, see [limit unused cached rows](../../data/cache.md#limit-unused-cached-rows). There is no `meta` in this payload.

**Example**

```ts
hook('itemGarbageCollect', ({ collection, key }) => {
  console.log(`evicted ${collection.name}#${key}`)
})
```

**See also**: [Cache](../../data/cache.md), [`afterCacheWrite`](#aftercachewrite).

### cacheConflict {#cacheconflict}

Called when a CRDT field-level merge detects conflicts on an item.

**Type**

```ts
interface CacheConflictPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  key: string | number
  /** Conflicting fields, with their local and remote values. */
  conflicts: FieldConflict[]
}
```

**Details**

Typical uses:

- Log conflict telemetry.
- Trigger custom conflict resolution workflows.
- Surface collaboration warnings in your UI layer.

**Example**

```ts
hook('cacheConflict', ({ collection, key, conflicts }) => {
  console.warn(`Conflict on ${collection.name}#${key}`, conflicts)
})
```

**See also**: [Cache](../../data/cache.md).

## Cache layers

[Layers](../../data/cache.md#layers) apply temporary changes on top of the cache, such as optimistic updates.

### cacheLayerAdd {#cachelayeradd}

Called after a cache layer was added.

**Type**

```ts
interface CacheLayerAddPayload {
  store: Store
  layer: CacheLayer
}
```

**Example**

```ts
hook('cacheLayerAdd', ({ layer }) => {
  console.log('layer added', layer.id, layer.collectionName)
})
```

**See also**: [`cacheLayerRemove`](#cachelayerremove), [Layers](../../data/cache.md#layers).

### cacheLayerRemove {#cachelayerremove}

Called after a cache layer was removed.

**Type**

```ts
interface CacheLayerRemovePayload {
  store: Store
  layer: CacheLayer
}
```

**Example**

```ts
hook('cacheLayerRemove', ({ layer }) => {
  console.log('layer removed', layer.id)
})
```

**See also**: [`cacheLayerAdd`](#cachelayeradd), [Layers](../../data/cache.md#layers).

## Local list membership

### resolveCreatePlacement {#resolvecreateplacement}

Lets a connector prove where a locally created row belongs in an already confirmed exact first page, so the optimistic row appears in the list at the right position.

**Type**

```ts
interface ResolveCreatePlacementPayload {
  store: Store
  collection: ResolvedCollection
  /** Options of the exact page being considered. */
  findOptions: FindManyOptions
  meta: CustomHookMeta
  /** The created row. */
  row: Record<string, unknown>
  /** Rows currently in that page. */
  rows: ReadonlyArray<Record<string, unknown>>
  /** Declare the position of the row in the page. */
  setPlacement: (placement: 'start' | 'end' | { before: string | number }) => void
}
```

**Details**

- The hook is synchronous and is called once for each eligible page. A page is eligible when it is the first page of a query using `localMembership: 'auto'` and its cached result is complete.
- Pages that already have an explicit placement (the `insertInto` option of `create`) are skipped: explicit placement takes precedence.
- Do not call `setPlacement` when you cannot prove membership and position for the row: the page is then left unchanged.
- The resolved placement is saved with the pending create, so the [offline](../../data/offline.md) plugin can restore it after a reload.

**Example**

```ts
hook('resolveCreatePlacement', ({ collection, findOptions, setPlacement }) => {
  // Lists sorted by newest first: a new row always goes first.
  if (collection.name === 'Todo' && findOptions.params?.sort === '-createdAt') {
    setPlacement('start')
  }
})
```

**See also**: [Insert a new row into an exact list](../../data/exact-cache.md#insert-into-exact-list), [`createItem`](./mutation.md#createitem).
