# Exact cache

Exact results keep the order and membership a server returned for a query, instead of recomputing the list from shared rows. This page covers how those results are retained, read, and extended with local writes.

## Exact results and retention {#exact-results-and-retention}

Each query saves its result, "not found" and empty lists included, so a query mounted again with the same options reads it cache-first. This is the saved query state, bounded separately from the row cache. Entries of mounted queries are always kept. Unused entries are checked every minute, as soon as the size limit is exceeded, and on `store.$cache.garbageCollect()`.

`queryStateRetention` defaults to 500 query identities, 1,000 pages, 50,000 saved row keys, and a 30 minute TTL. Set `maxSize`, `maxPages`, `maxKeys`, or `ttlMs` to override those limits. Pass `false` to keep saved query state forever (nothing is evicted). Fetch markers also expire with their query state.

```ts
const store = await createStore({
  schema,
  plugins,
  queryStateRetention: {
    ttlMs: 5 * 60_000, // drop after 5 minutes unused
    maxSize: 100, // keep at most 100 unused entries
  },
})
```

::: tip
The cache also bounds its deletion tombstones: `tombstoneGc` defaults to `{ intervalMs: 60_000, ttlMs: 86_400_000, maxSize: 10_000 }`.
:::

Mounted results, optimistic layers, pending durable list inserts, and rows written with `retain: true` are protected from row GC. Inactive exact pages are reclaimable. GC prefers reclaiming rows with no exact page references. If a required row is evicted, the next exact read treats the page as a cache miss.

Explicit retention lasts until the row is deleted or the cache is reset. It can keep more rows in memory than the configured unused-row limit. An application that needs a bounded offline working set should be able to rehydrate its durable rows before using them.

Row retention is configured separately; see [Limit unused cached rows](./cache.md#limit-unused-cached-rows).

## Exact page cache reads {#exact-page-cache-reads}

With `resultMode: 'responseRefs'`, a cached page represents an accepted server response in its original order. RStore can reuse it when its effective options match and all referenced rows are still available. After GC evicts a required row, the page fetches again instead of displaying a subset assembled from the shared cache. An accepted empty page is reusable too.

`page.cacheStatus` is `complete` when an exact result is available, `miss` when it is unavailable, and `untracked` for ordinary computed and no-cache pages. Use the query's fetch lanes for progress and `confirmed` for server confirmation. A page with pending offline creates can have rows while its status is `miss`.

Keep authenticated results within a store lifetime. Clear the store cache before changing identity or tenant. An explicit access denial invalidates the affected exact result. A transient error leaves a usable warm result available.

## Complete indexed scopes {#complete-indexed-scopes}

Connectors can support unpaginated `computed` queries with `cacheScope: { field, value }`. The field must have a single-field cache index. The transport must attest that the response contains every authorized row in that exact partition.

```ts
setResult(rows, { completeScope: { field: 'orderId', value: orderId }, revision })
```

RStore atomically replaces that partition, including when the authoritative result is empty. Existing optimistic changes remain visible, and a response racing a newer accepted write cannot remove it. GC invalidates scope completeness when it evicts a required row. Use exact response references for paginated or filtered views whose membership the backend controls.

## Insert a new row into an exact list {#insert-into-exact-list}

Computed queries already render matching local creates. Exact pages retain server membership and can display a local create through an explicit placement:

```ts
await store.todos.create({ id: crypto.randomUUID(), title: 'Draft' }, {
  insertInto: [{ page: query.getPageTarget(0), position: 'start' }],
})
```

Capture an existing exact list page before navigation. The insertion appears with the optimistic row and rolls back if creation fails. After acknowledgement, the list refresh adopts server membership and order. `localMembership: 'auto'` lets a connector place new rows in the first page when it can prove membership and position. Explicit placement takes precedence for the same page.

The offline plugin persists resolved placements with queued creates. Give offline creates stable client keys. On reload the pending rows reappear even when the server page is unavailable. The pending rows do not establish a complete page.

## See also

- [Query composables](./query.md#query-composables) and [confirmed results](./query.md#confirmed-results)
- [Pagination](./pagination.md)
- [Cache](./cache.md)
- [Offline](./offline.md)
