# Mutation hooks

Hooks that run when rstore creates, updates or deletes items. See the [hooks index](../hooks.md) for the list of all hooks, for [aborting](../hooks.md#aborting) and for [collection hook names](../hooks.md#collection-hooks-vs-plugin-hooks).

Order of a single mutation: `serializeItem`, `beforeMutation`, `createItem` / `updateItem` / `deleteItem`, `afterMutation`. A `*Many` mutation runs `beforeManyMutation`, `createMany` / `updateMany` / `deleteMany`, then `afterManyMutation`. A failure calls `mutationError`. If [batching](../../data/batching.md) is enabled, the [batch hooks](./batch.md) get the operations first.

## beforeMutation {#beforemutation}

Called before a single `create`, `update` or `delete`. Use it to edit the item that will be sent and applied optimistically.

**Type**

```ts
interface BeforeMutationPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  mutation: 'create' | 'update' | 'delete'
  key?: string | number
  item?: Partial<Item>
  /** Set a value at a (nested) path of the item. */
  modifyItem: (path: string, value: unknown) => void
  /** Replace the whole item. */
  setItem: (item: Partial<Item>) => void
  /** Operation log when the mutation comes from a form. */
  formOperations?: FormOperation[]
}
```

**Details**

All callbacks run (no abort).

**Example**

```ts
hook('beforeMutation', ({ mutation, modifyItem }) => {
  if (mutation === 'update') {
    modifyItem('updatedAt', new Date().toISOString())
  }
})
```

**See also**: [`afterMutation`](#aftermutation), [`beforeManyMutation`](#beforemanymutation).

## createItem {#createitem}

Called when rstore needs to create an item.

**Type**

```ts
interface CreateItemPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  /** Data of the item to create. */
  item: Partial<Item>
  getResult: () => Item | undefined
  /** Set the created item. A non-null item aborts the remaining callbacks unless `abort: false`. */
  setResult: (result: Item, options?: { abort?: boolean }) => void
  /** Don't call remaining hooks in the queue. */
  abort: () => void
  /** Operation log when the mutation comes from a form. */
  formOperations?: FormOperation[]
}
```

**Details**

- A non-null result aborts the remaining callbacks by default, so only one plugin creates the item. See [aborting](../hooks.md#aborting).
- Handle `formOperations` to persist relational edits, see [relational edits](#relational-edits).

**Example**

::: code-group

```ts [Vue]
hook('createItem', async (payload) => {
  const result = await fetch(`/api/${payload.collection.name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload.item),
  }).then(r => r.json())
  payload.setResult(result)
})
```

```ts [Nuxt]
hook('createItem', async (payload) => {
  const result = await $fetch(`/api/${payload.collection.name}`, {
    method: 'POST',
    body: payload.item,
  })
  payload.setResult(result)
})
```

:::

**See also**: [`createMany`](#createmany), [Mutations](../../data/mutation.md).

## createMany {#createmany} <Badge text="New in v0.7.3" />

Called when rstore needs to create several items at once with [`createMany()`](../../data/mutation.md#create-many).

**Type**

```ts
interface CreateManyPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  items: Array<Partial<Item>>
  getResult: () => Item[]
  /** Set the created items. A non-empty array aborts the remaining callbacks unless `abort: false`. */
  setResult: (result: Item[], options?: { abort?: boolean }) => void
  /** Don't call remaining hooks in the queue. */
  abort: () => void
}
```

**Details**

If no `createMany` hook is defined, rstore falls back to calling [`createItem`](#createitem) for each item. If `createMany` hooks are defined but none of them [aborts](../hooks.md#aborting), rstore also falls back to `createItem` per item. Calling `abort()` or `setResult(value)` with a non-empty array prevents this.

**Example**

```ts
hook('createMany', async (payload) => {
  const result = await fetch(`/api/${payload.collection.name}/batch`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload.items),
  }).then(r => r.json())
  payload.setResult(result)
})
```

**See also**: [`createItem`](#createitem), [Batching](../../data/batching.md).

## updateItem {#updateitem}

Called when rstore needs to update an existing item.

**Type**

```ts
interface UpdateItemPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  /** Key of the item to update. */
  key: string | number
  /** Data to update. */
  item: Partial<Item>
  getResult: () => Item | undefined
  /** Set the updated item. A non-null item aborts the remaining callbacks unless `abort: false`. */
  setResult: (result: Item, options?: { abort?: boolean }) => void
  /** Don't call remaining hooks in the queue. */
  abort: () => void
  /** Operation log when the mutation comes from a form. */
  formOperations?: FormOperation[]
}
```

**Details**

- A non-null result aborts the remaining callbacks by default. See [aborting](../hooks.md#aborting).
- `formOperations` is useful with `updateForm`, where the user may connect or disconnect related items, see [relational edits](#relational-edits).

**Example**

::: code-group

```ts [Vue]
hook('updateItem', async (payload) => {
  const result = await fetch(`/api/${payload.collection.name}/${payload.key}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload.item),
  }).then(r => r.json())
  payload.setResult(result)
})
```

```ts [Nuxt]
hook('updateItem', async (payload) => {
  const result = await $fetch(`/api/${payload.collection.name}/${payload.key}`, {
    method: 'PATCH',
    body: payload.item,
  })
  payload.setResult(result)
})
```

:::

**See also**: [`updateMany`](#updatemany), [Mutations](../../data/mutation.md).

## updateMany {#updatemany} <Badge text="New in v0.7.3" />

Called when rstore needs to update several items at once with [`updateMany()`](../../data/mutation.md#update-many).

**Type**

```ts
interface UpdateManyPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  /** Unlike `createMany`, each entry already contains its key. */
  items: Array<{ key: string | number, item: Partial<Item> }>
  getResult: () => Item[] | undefined
  /** Set the updated items. A non-empty array aborts the remaining callbacks unless `abort: false`. */
  setResult: (result: Item[], options?: { abort?: boolean }) => void
  /** Don't call remaining hooks in the queue. */
  abort: () => void
}
```

**Details**

If no `updateMany` hook is defined, rstore falls back to calling [`updateItem`](#updateitem) for each item. If `updateMany` hooks are defined but none of them [aborts](../hooks.md#aborting), rstore also falls back to `updateItem` per item. Calling `abort()` or `setResult(value)` with a non-empty array prevents this.

::: danger
Contrary to the `createMany` hook, `items` is an array of `{ key, item }` entries.
:::

**Example**

```ts
hook('updateMany', async (payload) => {
  const result = await fetch(`/api/${payload.collection.name}/batch`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload.items.map(i => i.item)),
  }).then(r => r.json())
  payload.setResult(result)
})
```

**See also**: [`updateItem`](#updateitem), [Batching](../../data/batching.md).

## deleteItem {#deleteitem}

Called when rstore needs to delete an existing item.

**Type**

```ts
interface DeleteItemPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  /** Key of the item to delete. */
  key: string | number
  /** Don't call remaining hooks in the queue. */
  abort: () => void
}
```

**Details**

There is no result to set: call `abort()` after handling the deletion if remaining plugins must not delete the item too. See [aborting](../hooks.md#aborting).

**Example**

```ts
hook('deleteItem', async (payload) => {
  await fetch(`/api/${payload.collection.name}/${payload.key}`, {
    method: 'DELETE',
  })
})
```

**See also**: [`deleteMany`](#deletemany), [Mutations](../../data/mutation.md).

## deleteMany {#deletemany} <Badge text="New in v0.7.3" />

Called when rstore needs to delete several items at once with [`deleteMany()`](../../data/mutation.md#delete-many).

**Type**

```ts
interface DeleteManyPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  keys: Array<string | number>
  /** Don't call remaining hooks in the queue. */
  abort: () => void
}
```

**Details**

If no `deleteMany` hook aborts, rstore falls back to [`deleteItem`](#deleteitem) for each key. Call `abort()` once the batch deletion is done.

**Example**

```ts
hook('deleteMany', async (payload) => {
  await fetch(`/api/${payload.collection.name}/batch`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload.keys),
  })
  payload.abort()
})
```

**See also**: [`deleteItem`](#deleteitem), [Batching](../../data/batching.md).

## afterMutation {#aftermutation}

Called after a single mutation completed. It can replace the result.

**Type**

```ts
interface AfterMutationPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  mutation: 'create' | 'update' | 'delete'
  key?: string | number
  item?: Partial<Item>
  getResult: () => Item | undefined
  setResult: (result: Item) => void
  /** Operation log when the mutation comes from a form. */
  formOperations?: FormOperation[]
}
```

**Details**

All callbacks run (no abort).

**Example**

```ts
hook('afterMutation', ({ mutation, collection, getResult }) => {
  if (mutation === 'create') {
    analytics.track(`${collection.name} created`, getResult())
  }
})
```

**See also**: [`beforeMutation`](#beforemutation), [`afterManyMutation`](#aftermanymutation).

## beforeManyMutation {#beforemanymutation}

Called before `createMany`, `updateMany` or `deleteMany`.

**Type**

```ts
interface BeforeManyMutationPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  mutation: 'create' | 'update' | 'delete'
  keys?: Array<string | number>
  items?: Array<Partial<Item>>
  /** Replace the items. */
  setItems: (items: Array<Partial<Item>>) => void
}
```

**Details**

All callbacks run (no abort).

**Example**

```ts
hook('beforeManyMutation', ({ mutation, items, setItems }) => {
  if (mutation === 'create' && items) {
    setItems(items.map(item => ({ ...item, source: 'import' })))
  }
})
```

**See also**: [`afterManyMutation`](#aftermanymutation), [`beforeMutation`](#beforemutation).

## afterManyMutation {#aftermanymutation}

Called after a `*Many` mutation completed. It can replace the results.

**Type**

```ts
interface AfterManyMutationPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  mutation: 'create' | 'update' | 'delete'
  keys?: Array<string | number>
  items?: Array<{ key?: string | number, item: Partial<Item> }>
  getResult: () => Item[]
  setResult: (result: Item[]) => void
}
```

**Details**

All callbacks run (no abort).

**Example**

```ts
hook('afterManyMutation', ({ mutation, collection, getResult }) => {
  console.log(`${mutation} ${getResult().length} ${collection.name}`)
})
```

**See also**: [`beforeManyMutation`](#beforemanymutation), [`afterMutation`](#aftermutation).

## mutationError {#mutationerror}

Observes a failed mutation, single or many.

**Type**

```ts
interface MutationErrorPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  mutation: 'create' | 'update' | 'delete'
  /** `true` for `*Many` mutations. */
  many: boolean
  /** Single-item target and input, when available. */
  key?: string | number
  item?: Partial<Item>
  /** Multiple targets and inputs, when available. */
  keys?: Array<string | number>
  items?: Array<Partial<Item> | { key?: string | number, item: Partial<Item> }>
  /** Original error, including non-`Error` thrown values. */
  error: unknown
}
```

**Details**

It is an observer: rstore does not wait for returned promises and ignores errors thrown by observers. The original error still reaches the caller of the mutation.

**Example**

```ts
hook('mutationError', ({ collection, mutation, error }) => {
  reportToMonitoring(`${mutation} ${collection.name} failed`, error)
})
```

**See also**: [`fetchError`](./fetch.md#fetcherror).

## Relational edits from forms {#relational-edits}

When a mutation originates from a form object (`createForm` or `updateForm`), `formOperations` contains the full operation log of the form, including relational `connect`, `disconnect` and `set` operations. A plugin can use it to update junction tables or foreign keys on related collections.

```ts
hook('updateItem', async (payload) => {
  const result = await $fetch(`/api/${payload.collection.name}/${payload.key}`, {
    method: 'PATCH',
    body: payload.item,
  })
  payload.setResult(result)

  // Process relational edits from the form
  for (const op of payload.formOperations ?? []) {
    if (op.type === 'connect') {
      await $fetch(`/api/${payload.collection.name}/${payload.key}/relations/${String(op.field)}`, {
        method: 'POST',
        body: op.newValue,
      })
    }
    else if (op.type === 'disconnect') {
      await $fetch(`/api/${payload.collection.name}/${payload.key}/relations/${String(op.field)}`, {
        method: 'DELETE',
        body: op.oldValue,
      })
    }
  }
})
```

For `createItem`, create the main item first, then use its key for the relation requests. `formOperations` is `undefined` when the mutation does not come from a form, for example with `store.MyCollection.create()`. In [batched](./batch.md) mutations, each operation keeps its own `formOperations`. See the [forms guide](../../data/form.md).
