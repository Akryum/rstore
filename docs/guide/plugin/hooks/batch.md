# Batch hooks <Badge text="New in v0.9" />

These hooks are only invoked when [batching](../../data/batching.md) is enabled on the store. They receive the operations queued during a tick so a plugin can combine them into a single request. See the [Batching guide](../../data/batching.md) for a full walkthrough, and the [hooks index](../hooks.md) for all hooks.

Each batch hook receives **per-operation handles**: individual objects with their own `setResult` / `setError`. A plugin resolves only the operations it owns. Unresolved operations automatically fall through to the next tier:

1. [`batch`](#batch): all fetches and mutations across every collection.
2. [`batchFetch`](#batchfetch) / [`batchMutate`](#batchmutate): one call per collection (and per mutation type for mutations), with every operation still unresolved.
3. The individual `fetchFirst` / `createItem` / `updateItem` / `deleteItem` hooks as a final fallback per remaining operation.

## Operations {#operations}

Every batch operation exposes:

| Property | Description |
|---|---|
| `type` | `'fetchFirst'`, or `'create' \| 'update' \| 'delete'`. |
| `collection` | The resolved collection. |
| `key` | Key of the item (fetches, updates, deletes). |
| `item` | Input item (creates and updates). |
| `findOptions` | Resolved find options (fetch operations only). |
| `meta` | Per-operation hook metadata. |
| `formOperations` | Form operation log of the call (mutations), see [form operations](../hooks.md#form-operations). |
| `setResult(item, options?)` | Resolve this operation. Fetch operations accept `{ marker }` in `options`. |
| `setError(error)` | Reject this operation without affecting siblings. |
| `resolved` | `true` once `setResult` or `setError` was called. |

Operations grouped in one batch each keep their own `formOperations`, which reach the individual hooks unchanged on fallback.

## batch {#batch}

A single hook that receives every batched fetch and mutation, across every collection. Use it when one request can carry everything (for example a GraphQL document).

**Type**

```ts
interface BatchPayload {
  store: Store
  meta: CustomHookMeta
  /** Batch group name. */
  group: string
  /** Every operation in the batch. */
  operations: Array<BatchFetchOperation | BatchMutationOperation>
  /** Fetch operations only. */
  fetches: BatchFetchOperation[]
  /** Mutation operations only. */
  mutations: BatchMutationOperation[]
}
```

**Details**

Call `op.setResult(item)` / `op.setError(error)` on the specific operations this plugin handles. Operations you don't resolve fall through to the next tier.

**Example**

```ts
hook('batch', async ({ fetches }) => {
  const rows = await postGraphql(buildDocument(fetches.map(op => [op.collection.name, op.key])))
  fetches.forEach((op, index) => op.setResult(rows[index]))
})
```

**See also**: [`batchFetch`](#batchfetch), [`batchMutate`](#batchmutate), [Batching](../../data/batching.md).

## batchFetch {#batchfetch}

Called once per collection when multiple keyed `findFirst` calls were queued for that collection. It only receives operations still unresolved after [`batch`](#batch).

**Type**

```ts
interface BatchFetchPayload {
  store: Store
  meta: CustomHookMeta
  group: string
  collection: ResolvedCollection
  /** Fetch operations with per-operation `setResult` / `setError`. */
  operations: BatchFetchOperation[]
}
```

**Details**

Resolve each operation with `op.setResult(item)`, passing `undefined` if no row was returned. Operations left unresolved fall back to the individual [`fetchFirst`](./fetch.md#fetchfirst) hook.

**Example**

```ts
hook('batchFetch', async ({ collection, operations }) => {
  const rows = await fetch(`/api/${collection.name}?ids=${operations.map(op => op.key).join(',')}`)
    .then(r => r.json())
  for (const op of operations) {
    op.setResult(rows.find((row: any) => collection.getKey(row) === op.key))
  }
})
```

**See also**: [`batch`](#batch), [`fetchFirst`](./fetch.md#fetchfirst).

## batchMutate {#batchmutate}

Called once per `(collection, mutation type)` group with every mutation operation still unresolved after [`batch`](#batch).

**Type**

```ts
interface BatchMutatePayload {
  store: Store
  meta: CustomHookMeta
  group: string
  collection: ResolvedCollection
  mutation: 'create' | 'update' | 'delete'
  /** Mutation operations with per-operation `setResult` / `setError`. */
  operations: BatchMutationOperation[]
}
```

**Details**

For `create` and `update`, resolve each operation with `op.setResult(returnedItem)`. For `delete`, `op.setResult(undefined)` is enough to mark the operation handled. Unresolved operations fall back to the individual [`createItem`](./mutation.md#createitem), [`updateItem`](./mutation.md#updateitem) or [`deleteItem`](./mutation.md#deleteitem) hooks.

**Example**

```ts
hook('batchMutate', async ({ collection, mutation, operations }) => {
  if (mutation !== 'create') {
    return
  }
  const rows = await fetch(`/api/${collection.name}/batch`, {
    method: 'POST',
    body: JSON.stringify(operations.map(op => op.item)),
  }).then(r => r.json())
  operations.forEach((op, index) => op.setResult(rows[index]))
})
```

**See also**: [`batch`](#batch), [Mutation hooks](./mutation.md).
