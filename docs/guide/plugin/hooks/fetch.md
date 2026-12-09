# Fetch hooks

Hooks that run when rstore reads data: resolving find options, fetching items and relations, and converting items between your source and rstore. See the [hooks index](../hooks.md) for the list of all hooks and for [aborting](../hooks.md#aborting).

Order of a fetch: `resolveFindOptions`, then (when the [fetch policy](../../data/query.md#fetch-policy) needs a fetch) `beforeFetch`, `fetchFirst` / `fetchMany`, `afterFetch`, `parseItem` for each result, and `fetchRelations` when `include` is used. A failure calls `fetchError`.

## resolveFindOptions {#resolvefindoptions} <Badge text="New in v0.8.3" />

Called each time rstore resolves the find options of a read (queries, `findFirst`, `findMany`, subscriptions...), after store defaults were applied. Use it to add defaults or normalize options for every read.

**Type**

```ts
interface ResolveFindOptionsPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  /** `true` for list reads, `false` for single-item reads. */
  many: boolean
  findOptions?: FindManyOptions | FindFirstOptions
  /** Merge options into the resolved find options. */
  updateFindOptions: (findOptions: FindManyOptions | FindFirstOptions) => void
}
```

**Details**

- The hook is synchronous: its callback cannot return a promise that rstore waits for.
- Options are resolved once per read: already resolved options are reused as is.
- Subscription hooks receive options resolved with this hook, see [`subscribe`](./realtime.md#subscribe).

**Example**

```ts
hook('resolveFindOptions', ({ many, collection, updateFindOptions }) => {
  if (many && collection.name === 'Todo') {
    updateFindOptions({ params: { sort: 'createdAt' } })
  }
})
```

**See also**: [`beforeFetch`](#beforefetch), [Queries](../../data/query.md).

## beforeFetch {#beforefetch}

Called just before rstore fetches data (single item or list). It can update the find options used by the fetch hooks.

**Type**

```ts
interface BeforeFetchPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  /** Key passed to the query, for single-item fetches. */
  key?: string | number
  findOptions?: FindOptions
  /** `true` for list fetches. */
  many: boolean
  /** Merge options into the find options of this fetch. */
  updateFindOptions: (findOptions: FindOptions) => void
}
```

**Details**

All callbacks run (no abort). The hook runs even when the fetch is [batched](../../data/batching.md).

**Example**

```ts
hook('beforeFetch', ({ updateFindOptions, findOptions }) => {
  updateFindOptions({ params: { ...findOptions?.params, locale: 'en' } })
})
```

**See also**: [`resolveFindOptions`](#resolvefindoptions), [`afterFetch`](#afterfetch).

## fetchFirst {#fetchfirst}

Called when rstore determines it needs to fetch one item, depending on the state of the cache and the [fetch policy](../../data/query.md#fetch-policy).

**Type**

```ts
interface FetchFirstPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  /** Key passed to the query. */
  key?: string | number
  /** Find options such as `filter` or `params`. */
  findOptions?: FindOptions
  getResult: () => Item | undefined
  /** Set the item. A non-null item aborts the remaining callbacks unless `abort: false`. */
  setResult: (result: Item | undefined, options?: { abort?: boolean }) => void
  /** Remember that this query shape was fetched (see details). */
  setMarker: (marker: string | undefined) => void
  /** Don't call remaining hooks in the queue. */
  abort: () => void
}
```

**Details**

- Markers are used when a query is not keyed by item key. For example, a "many with filter" query uses markers to remember whether that specific query shape has already been fetched.
- With several plugins able to fetch the same collection (one local, one remote), the first plugin to set a non-null result wins. See [aborting](../hooks.md#aborting).
- A [batchable](../../data/batching.md) keyed fetch goes through the [batch hooks](./batch.md) first, and only unresolved operations reach `fetchFirst`.

**Example**

::: code-group

```ts [Vue]
hook('fetchFirst', async (payload) => {
  if (payload.key) {
    // Based on a key
    const result = await fetch(`/api/${payload.collection.name}/${payload.key}`)
      .then(r => r.json())
    payload.setResult(result)
  }
  else {
    // Using filters
    const result = await fetch(`/api/${payload.collection.name}?filter=${payload.findOptions.params.filter}&limit=1`)
      .then(r => r.json())
    payload.setResult(result?.[0])
  }
})
```

```ts [Nuxt]
hook('fetchFirst', async (payload) => {
  if (payload.key) {
    // Based on a key
    const result = await $fetch(`/api/${payload.collection.name}/${payload.key}`)
    payload.setResult(result)
  }
  else {
    // Using filters
    const result = await $fetch(`/api/${payload.collection.name}`, {
      query: {
        filter: payload.findOptions.params.filter,
        limit: 1,
      },
    })
    payload.setResult(result?.[0])
  }
})
```

:::

**See also**: [`fetchMany`](#fetchmany), [`cacheFilterFirst`](./cache.md#cachefilter), [Queries](../../data/query.md).

## fetchMany {#fetchmany}

Called when rstore determines it needs to fetch a list of items, depending on the state of the cache and the [fetch policy](../../data/query.md#fetch-policy).

**Type**

```ts
interface FetchManyPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  /** Find options such as `filter`, `params`, `pageIndex` or `pageSize`. */
  findOptions?: FindOptions
  getResult: () => Item[]
  /** Set the items. A non-empty array aborts the remaining callbacks unless `abort: false`. */
  setResult: (result: Item[], options?: {
    abort?: boolean
    /** Attest that every authorized row of this partition was returned. */
    completeScope?: { field: string, value: string | number }
    /** Comparable backend snapshot revision. */
    revision?: number | string
  }) => void
  /** Remember that this query shape was fetched. */
  setMarker: (marker: string | undefined) => void
  /** Don't call remaining hooks in the queue. */
  abort: () => void
}
```

**Details**

- A non-empty result aborts the remaining callbacks by default. An empty result also aborts when `completeScope` is set. See [aborting](../hooks.md#aborting).
- `completeScope` and `revision` let the cache treat the result as a complete indexed partition, see [exact cache](../../data/exact-cache.md#complete-indexed-scopes).
- `findOptions.pageIndex` and `pageSize` are exposed for [pagination](../../data/pagination.md): send them to the backend accordingly.

**Example**

::: code-group

```ts [Vue]
hook('fetchMany', async (payload) => {
  const result = await fetch(`/api/${payload.collection.name}?filter=${payload.findOptions.params.filter}`)
    .then(r => r.json())
  payload.setResult(result)
})
```

```ts [Nuxt]
hook('fetchMany', async (payload) => {
  const result = await $fetch(`/api/${payload.collection.name}`, {
    query: {
      filter: payload.findOptions.params.filter,
    },
  })
  payload.setResult(result)
})
```

:::

**See also**: [`fetchFirst`](#fetchfirst), [`cacheFilterMany`](./cache.md#cachefilter), [Pagination](../../data/pagination.md).

## afterFetch {#afterfetch}

Called after the fetch hooks completed and before the result is parsed and written to the cache. Use it to adjust the final result.

**Type**

```ts
interface AfterFetchPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  key?: string | number
  findOptions?: FindOptions
  /** `true` for list fetches. */
  many: boolean
  /** Items for list fetches, an item or `undefined` for single-item fetches. */
  getResult: () => Item[] | Item | undefined
  setResult: (result: Item) => void
}
```

**Details**

All callbacks run (no abort).

**Example**

```ts
hook('afterFetch', ({ getResult, setResult, many }) => {
  const result = getResult()
  if (!many && result) {
    setResult({ ...result, fetchedAt: Date.now() })
  }
})
```

**See also**: [`beforeFetch`](#beforefetch), [`parseItem`](#parseitem).

## fetchError {#fetcherror}

Observes a failed fetch, for example to report errors to a monitoring service.

**Type**

```ts
interface FetchErrorPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  key?: string | number
  findOptions?: FindOptions
  /** `true` for list fetches. */
  many: boolean
  /** Original error, including non-`Error` thrown values. */
  error: unknown
}
```

**Details**

- It is an observer: rstore does not wait for returned promises and ignores errors thrown by observers. The original error still reaches the caller of the query.
- Each failed fetch is reported once, even when several branches of the operation reject.

**Example**

```ts
hook('fetchError', ({ collection, error }) => {
  reportToMonitoring(`fetch ${collection.name} failed`, error)
})
```

**See also**: [`mutationError`](./mutation.md#mutationerror).

## fetchRelations {#fetchrelations}

Called when a query uses `include` and rstore needs to fetch the related items. Learn more about [relations](../../schema/relations.md) and [querying them](../../data/query.md#fetching-relations).

**Type**

```ts
interface FetchRelationsPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  /** Key passed to the query. */
  key?: string | number
  /** Find options, with a non-empty `include`. */
  findOptions: FindOptions & { include: Record<string, unknown> }
  /** `true` for list queries. */
  many: boolean
  /** Items the relations are fetched for. */
  getResult: () => Item
  /** Don't call remaining hooks in the queue. */
  abort: () => void
}
```

**Details**

- Use any store method inside the callback, such as `findFirst` or `findMany`, to fetch the related data. Results are written to the cache, so the relations resolve from there.
- The hook only runs when the fetch policy allows fetching data.

**Example**

With a `Comment` collection whose `author` relation points to `User`:

```ts
const commentCollection = defineCollection({
  name: 'Comment',
  relations: {
    author: {
      to: {
        User: {
          on: 'id', // User.id
          eq: 'authorId', // Comment.authorId
        },
      },
    },
  },
})

const { data: comments } = store.comments.query(q => q.many({
  include: {
    author: true,
  },
}))
```

A plugin can fetch the authors of all fetched comments:

```ts
hook('fetchRelations', async (payload) => {
  // Retrieve the data from the query that needs relations
  const payloadResult = payload.getResult()
  const items: any[] = Array.isArray(payloadResult) ? payloadResult : [payloadResult]

  await Promise.all(items.map(async (item) => {
    const key = payload.collection.getKey(item)
    if (!key) {
      return
    }

    // Read the item from the cache to also include computed properties
    const currentItem = payload.store.$cache.readItem({
      collection: payload.collection,
      key,
    })
    if (!currentItem) {
      return
    }

    for (const relationKey in payload.findOptions.include) {
      if (!payload.findOptions.include[relationKey]) {
        continue
      }

      const relation = payload.collection.relations[relationKey]
      if (!relation) {
        throw new Error(`Relation "${relationKey}" does not exist on collection "${payload.collection.name}"`)
      }

      await Promise.all(Object.keys(relation.to).map((collectionName) => {
        const relationData = relation.to[collectionName]!
        // e.g. { 'users.id': 'comments.authorId' }
        const mapping = Object.entries(relationData.on)[0]
        if (!mapping) {
          return Promise.resolve()
        }
        const [targetField, sourceField] = mapping
        const targetProp = targetField.split('.').at(1)
        const sourceProp = sourceField.split('.').at(1)
        if (!targetProp || !sourceProp) {
          return Promise.resolve()
        }
        return payload.store.$collection(collectionName).findMany({
          params: {
            filter: `${targetProp}:${currentItem[sourceProp]}`,
          },
        })
      }))
    }
  }))
})
```

**See also**: [Relations](../../schema/relations.md), [Queries](../../data/query.md#fetching-relations).

## parseItem {#parseitem}

Called for each item received from a source (fetch results, mutation results, embedded relations, pushed live results) before it is written to the cache. Use it to convert raw values, for example date strings into `Date` objects.

**Type**

```ts
interface ParseItemPayload {
  store: Store
  /** Always an empty object. */
  meta: CustomHookMeta
  collection: ResolvedCollection
  /** Raw item. */
  item: Item
  /** Set a value at a (nested) path of the item. */
  modifyItem: (path: string, value: unknown) => void
}
```

**Details**

- The hook is synchronous.
- Collection `fields` with a `parse` option, and items embedded in relations, are handled by a built-in `parseItem` callback registered when the store is created.
- Use [`serializeItem`](#serializeitem) for the opposite direction.

**Example**

```ts
hook('parseItem', ({ collection, item, modifyItem }) => {
  if (collection.name === 'Event' && typeof item.startsAt === 'string') {
    modifyItem('startsAt', new Date(item.startsAt))
  }
})
```

**See also**: [`serializeItem`](#serializeitem), [Collections](../../schema/collection.md).

## serializeItem {#serializeitem}

Called on the item of a mutation before it is sent to your source (and before optimistic updates are computed). The opposite of [`parseItem`](#parseitem).

**Type**

```ts
interface SerializeItemPayload {
  store: Store
  /** Always an empty object. */
  meta: CustomHookMeta
  collection: ResolvedCollection
  item: Item
  /** Set a value at a (nested) path of the item. */
  modifyItem: (path: string, value: unknown) => void
}
```

**Details**

- The hook is synchronous.
- Collection `fields` with a `serialize` option are handled by a built-in `serializeItem` callback registered when the store is created.

**Example**

```ts
hook('serializeItem', ({ collection, item, modifyItem }) => {
  if (collection.name === 'Event' && item.startsAt instanceof Date) {
    modifyItem('startsAt', item.startsAt.toISOString())
  }
})
```

**See also**: [`parseItem`](#parseitem), [Mutation hooks](./mutation.md).
