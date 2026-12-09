# Complete scopes and local create placement

Two opt-in features let the Drizzle connector prove things about a list response, so the core cache can treat it as authoritative:

- a **complete scope**: the response holds every authorized row of one partition (for example all line items of an order), so the cache replaces that partition atomically, including when it is empty. Core behavior is described in [Complete indexed scopes](../../guide/data/exact-cache.md#complete-indexed-scopes).
- **local create placement**: a row created locally can be placed in an exact list page ([`responseRefs`](../../guide/data/exact-cache.md#exact-page-cache-reads) result mode with `localMembership: 'auto'`) at the right position without waiting for the server. See [Insert a new row into an exact list](../../guide/data/exact-cache.md#insert-into-exact-list).

The server must vouch for each response, because only your code knows whether the read was authorized and exhaustive. The module never attests on its own, and normal response bodies stay unchanged: attestations travel in the `x-rstore-query-cache` response header.

## Complete scopes {#complete-scopes}

### 1. Register the scope field {#register}

Map each collection to the one field that defines its partitions with [`cacheScopeFields`](./configuration.md#cachescopefields). The module creates a single-field cache index on it.

```ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    cacheScopeFields: { lineItems: 'orderId' },
  },
})
```

### 2. Query by equality {#query}

A query requests a complete scope when it is a `many` query that:

- filters with a single `eq` on the registered field, with a string or finite number value (`eq('orderId', id)`),
- has no pagination (`pageIndex` / `pageSize`), no client-side `filter` function, and no params other than `orderBy`,
- does not use `fetchPolicy: 'no-cache'` or `resultMode: 'responseRefs'`.

```ts
const { data: lineItems } = await store.lineItems.query(q => q.many({
  where: eq('orderId', orderId),
}))
```

The client then sends the request with `x-rstore-query-cache: scope`.

### 3. Attest on the server {#attest}

In the table's `index.get.after` hook, read `requestedCacheScope` and call `confirmCompleteScope(scope, revision?)`, only after establishing that the read was authorized and covers the entire partition.

```ts
// server/plugins/scopes.ts
export default defineNitroPlugin(() => {
  hooksForTable(tables.lineItems, {
    'index.get.after': async ({ event, requestedCacheScope, confirmCompleteScope }) => {
      if (!requestedCacheScope)
        return
      // Permission check: the user must see the whole order,
      // otherwise a partial result would wrongly replace the partition.
      await requireOrderAccess(event, requestedCacheScope.value)
      confirmCompleteScope(requestedCacheScope, await getOrderRevision(requestedCacheScope.value))
    },
  })
})
```

Do not attest empty results that are empty only because of permission filtering.

`revision` is an optional comparable snapshot revision (a field timestamp) forwarded to the core cache as the scope's `revision`.

### Conditions checked by the module {#conditions}

`confirmCompleteScope` is ignored (no header is sent) unless all of these hold:

- the request came with the `scope` cache mode, and the scope you pass equals the requested one (`field` and `value`),
- the request has no `offset`, no `limit`, no `keys`, and no `columns` (projections),
- the number of rows is below the effective limit, so a response that hit the [`maxLimit`](./configuration.md#querylimits) cap is never attested,
- the response was not replaced with `setResult` in the same hook.

## Local create placement {#create-placement}

For a `responseRefs` query with `localMembership: 'auto'`, the server hook can call `confirmLocalCreatePlacement()` after approving that the filter, row visibility and ordering are plain and computed from stored columns.

```ts
hooksForTable(tables.lineItems, {
  'index.get.after': async ({ requestedCacheScope, confirmLocalCreatePlacement }) => {
    if (requestedCacheScope)
      confirmLocalCreatePlacement()
  },
})
```

The module ignores the call unless:

- the request used the `placement` cache mode and has an exact single-field `eq` filter,
- it has no `offset`, `keys` or `columns`, and has a non-empty `orderBy`,
- no `index.get.before` hook added computed `extras` to the query, and the result was not replaced.

The client then infers the position itself, and only when all of these are true:

- the dialect is SQLite,
- the query has an exact `eq` filter, and `orderBy` entries of the form `field.asc` or `field.desc`,
- the last `orderBy` entry is the collection's only primary key column,
- the sorted values are concrete safe integers or plain ASCII strings, so the comparison matches SQLite's default ordering.

Otherwise no placement is inferred. Pass an explicit `createPlacement` for server-computed filters or ordering, or other dialects, see [Insert a new row into an exact list](../../guide/data/exact-cache.md#insert-into-exact-list).

## See also

- [Configuration: `cacheScopeFields`](./configuration.md#cachescopefields)
- [Exact cache guide](../../guide/data/exact-cache.md)
- [Querying data](../../guide/data/query.md)
- [Hooks and recipes](./hooks-recipes.md#hooks)
