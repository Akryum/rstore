# Plugin Hooks

Hooks let a plugin take part in the lifecycle of a store: fetching, mutating, reading and writing the cache, subscriptions, offline sync and more. [Learn more](./setup.md#hooks) about registering hooks in a plugin.

```ts
import { definePlugin } from '@rstore/vue'

export default definePlugin({
  name: 'my-plugin',
  setup({ hook }) {
    hook('fetchMany', async (payload) => {
      payload.setResult(await loadRows(payload.collection.name))
    })
  },
})
```

Each hook callback receives a single `payload` object. Callbacks of a hook run one after the other, in plugin order (see [Category](./setup.md#category) and [Sorting plugins](./setup.md#sorting-plugins)). The hooks are typed by `HookDefinitions` in `@rstore/shared`.

## All hooks {#all-hooks}

| Hook | Category | Purpose |
|---|---|---|
| [`resolveFindOptions`](./hooks/fetch.md#resolvefindoptions) | Fetch | Adjust the resolved find options of any read. |
| [`beforeFetch`](./hooks/fetch.md#beforefetch) | Fetch | Run before a fetch, and update its find options. |
| [`fetchFirst`](./hooks/fetch.md#fetchfirst) | Fetch | Fetch one item. |
| [`fetchMany`](./hooks/fetch.md#fetchmany) | Fetch | Fetch a list of items. |
| [`afterFetch`](./hooks/fetch.md#afterfetch) | Fetch | Run after a fetch, and replace its result. |
| [`fetchError`](./hooks/fetch.md#fetcherror) | Fetch | Observe a failed fetch. |
| [`fetchRelations`](./hooks/fetch.md#fetchrelations) | Fetch | Fetch the relations requested with `include`. |
| [`parseItem`](./hooks/fetch.md#parseitem) | Fetch | Transform an item received from a source. |
| [`serializeItem`](./hooks/fetch.md#serializeitem) | Fetch | Transform an item before it is sent to a source. |
| [`beforeMutation`](./hooks/mutation.md#beforemutation) | Mutation | Run before a single mutation, and edit its item. |
| [`createItem`](./hooks/mutation.md#createitem) | Mutation | Create an item. |
| [`createMany`](./hooks/mutation.md#createmany) | Mutation | Create several items at once. |
| [`updateItem`](./hooks/mutation.md#updateitem) | Mutation | Update an item. |
| [`updateMany`](./hooks/mutation.md#updatemany) | Mutation | Update several items at once. |
| [`deleteItem`](./hooks/mutation.md#deleteitem) | Mutation | Delete an item. |
| [`deleteMany`](./hooks/mutation.md#deletemany) | Mutation | Delete several items at once. |
| [`afterMutation`](./hooks/mutation.md#aftermutation) | Mutation | Run after a single mutation, and replace its result. |
| [`beforeManyMutation`](./hooks/mutation.md#beforemanymutation) | Mutation | Run before a `*Many` mutation, and edit its items. |
| [`afterManyMutation`](./hooks/mutation.md#aftermanymutation) | Mutation | Run after a `*Many` mutation, and replace its results. |
| [`mutationError`](./hooks/mutation.md#mutationerror) | Mutation | Observe a failed mutation. |
| [`beforeCacheReadFirst`](./hooks/cache.md#beforecachereadfirst) | Cache | Adjust the marker of a single-item cache read. |
| [`beforeCacheReadMany`](./hooks/cache.md#beforecachereadmany) | Cache | Adjust the marker or filter of a list cache read. |
| [`cacheFilterFirst`](./hooks/cache.md#cachefilter) | Cache | Pick the cached item for custom filters. |
| [`cacheFilterMany`](./hooks/cache.md#cachefilter) | Cache | Filter cached lists for custom filters. |
| [`afterCacheWrite`](./hooks/cache.md#aftercachewrite) | Cache | Observe cache writes and deletes. |
| [`afterCacheReset`](./hooks/cache.md#aftercachereset) | Cache | Observe a cache reset or clear. |
| [`itemGarbageCollect`](./hooks/cache.md#itemgarbagecollect) | Cache | Observe an unused item being evicted. |
| [`cacheConflict`](./hooks/cache.md#cacheconflict) | Cache | Observe CRDT field conflicts. |
| [`cacheLayerAdd`](./hooks/cache.md#cachelayeradd) | Cache | Observe a cache layer being added. |
| [`cacheLayerRemove`](./hooks/cache.md#cachelayerremove) | Cache | Observe a cache layer being removed. |
| [`resolveCreatePlacement`](./hooks/cache.md#resolvecreateplacement) | Cache | Place a locally created row in an exact list. |
| [`subscribe`](./hooks/realtime.md#subscribe) | Realtime | Open a subscription. |
| [`unsubscribe`](./hooks/realtime.md#unsubscribe) | Realtime | Close a subscription. |
| [`batch`](./hooks/batch.md#batch) | Batch | Handle every batched operation. |
| [`batchFetch`](./hooks/batch.md#batchfetch) | Batch | Handle batched keyed fetches of one collection. |
| [`batchMutate`](./hooks/batch.md#batchmutate) | Batch | Handle batched mutations of one collection and type. |
| [`sync`](./hooks/sync.md#sync) | Sync | Run a store-wide sync. |
| [`syncCollection`](./hooks/sync.md#synccollection) | Sync | Pull remote changes of one collection. |
| [`init`](./hooks/lifecycle.md#init) | Lifecycle | The store was created. |
| [`moduleResolved`](./hooks/lifecycle.md#moduleresolved) | Lifecycle | A module was resolved. |
| [`dispose`](./hooks/lifecycle.md#dispose) | Lifecycle | The cache is being disposed. |

## Collection hooks and plugin hooks {#collection-hooks-vs-plugin-hooks}

The `hooks` option of [`defineCollection`](../schema/collection.md#collection-hooks) uses short names: `fetchFirst`, `fetchMany`, `create`, `createMany`, `update`, `updateMany`, `delete` and `deleteMany`. They only handle one collection and receive simplified payloads.

A built-in plugin forwards them to the plugin hooks of this reference, which are named after the operation target:

| Collection hook | Plugin hook |
|---|---|
| `fetchFirst` | [`fetchFirst`](./hooks/fetch.md#fetchfirst) |
| `fetchMany` | [`fetchMany`](./hooks/fetch.md#fetchmany) |
| `create` | [`createItem`](./hooks/mutation.md#createitem) |
| `createMany` | [`createMany`](./hooks/mutation.md#createmany) |
| `update` | [`updateItem`](./hooks/mutation.md#updateitem) |
| `updateMany` | [`updateMany`](./hooks/mutation.md#updatemany) |
| `delete` | [`deleteItem`](./hooks/mutation.md#deleteitem) |
| `deleteMany` | [`deleteMany`](./hooks/mutation.md#deletemany) |

The built-in plugin has the `remote` category and runs before the other `remote` plugins. When a collection defines the matching hook, it aborts the remaining callbacks, so plugin hooks do not run for that collection and operation.

## Aborting {#aborting}

Some hooks can stop the remaining callbacks of the same hook, which lets several plugins compete for the same collections (for example one local and one remote plugin).

- Hooks with an `abort()` function on their payload: `fetchFirst`, `fetchMany`, `fetchRelations`, `createItem`, `createMany`, `updateItem`, `updateMany`, `deleteItem` and `deleteMany`. Calling it stops the callbacks registered after yours.
- `setResult(value)` aborts automatically when `value` is non-null (non-empty for arrays) on `fetchFirst`, `fetchMany`, `createItem`, `createMany`, `updateItem` and `updateMany`. Pass `{ abort: false }` as the second argument to keep the remaining callbacks running.

```ts
hook('fetchFirst', async (payload) => {
  // A non-null result aborts the remaining `fetchFirst` callbacks.
  payload.setResult(cache.get(payload.key))
  // A null result lets them run.
})

hook('fetchFirst', async (payload) => {
  // Keep the remaining callbacks running.
  payload.setResult(cache.get(payload.key), { abort: false })
})

hook('deleteItem', async (payload) => {
  if (payload.collection.name === 'MyCollection') {
    await removeFromMySource(payload.key)
    // Stop the remaining `deleteItem` callbacks.
    payload.abort()
  }
})
```

For `fetchMany`, an empty array does not abort, unless the result is declared complete (see [`fetchMany`](./hooks/fetch.md#fetchmany)).

The `createMany`, `updateMany` and `deleteMany` hooks also decide whether rstore falls back to the single-item hook: if none of them aborts, rstore calls `createItem`, `updateItem` or `deleteItem` for each item.

Hooks without `abort()` (for example `beforeFetch`, `afterFetch` and the cache hooks) always run every callback.

## Metadata {#metadata}

Most hook payloads have a `meta` object that can store any kind of metadata. For example, it can be used to expose additional information from the server to the queries.

Its type can be extended like this:

```ts
// hook.d.ts

declare module '@rstore/vue' {
  export interface CustomHookMeta {
    totalPage?: number
  }
}

export {}
```

Fields prefixed with `$` are reserved for rstore (for example `$resultVersion`, see [live results ordering](../data/live.md#order-server-results)).

## Form operations {#form-operations}

When a mutation comes from a [form](../data/form.md) (`createForm` or `updateForm`), the payload of `createItem`, `updateItem`, `beforeMutation`, `afterMutation` and the batch mutation operations include `formOperations`: the operation log of the form, including relational `connect`, `disconnect` and `set` operations. It is `undefined` when the mutation does not come from a form, for example when calling `store.MyCollection.create()` directly. See [relational edits](./hooks/mutation.md#relational-edits).

## Hook pages

- [Fetch hooks](./hooks/fetch.md): fetching, find options, parsing and serializing.
- [Mutation hooks](./hooks/mutation.md): create, update and delete, single and many.
- [Cache hooks](./hooks/cache.md): cache reads, writes, layers and custom filtering.
- [Realtime hooks](./hooks/realtime.md): `subscribe` and `unsubscribe`.
- [Batch hooks](./hooks/batch.md): combine operations into fewer requests.
- [Sync hooks](./hooks/sync.md): offline and local-first synchronization.
- [Lifecycle hooks](./hooks/lifecycle.md): store creation, modules and disposal.

## See also

- [Plugin setup](./setup.md)
- [Collection hooks](../schema/collection.md#collection-hooks)
- [Queries](../data/query.md) and [mutations](../data/mutation.md)
