# Sync hooks

Hooks used by offline and local-first plugins to synchronize the local cache with remote sources. See the [Offline guide](../../data/offline.md) for the complete setup, and the [hooks index](../hooks.md) for all hooks.

## sync {#sync}

Called by `store.$sync()`. Use it for work that spans the whole store, such as replaying queued mutations before pulling data.

**Type**

```ts
interface SyncPayload {
  store: Store
  meta: CustomHookMeta
  /** Cancellation signal from `store.$sync({ signal })`. */
  signal?: AbortSignal
  /** Report progress of this callback. */
  setProgress: (info: { percent: number, message?: string }) => void
  /** Mark a collection as loaded from local storage. */
  setCollectionLoaded: (collectionName: string) => void
  /** Mark a collection as successfully synced with the remote. */
  setCollectionSynced: (collectionName: string) => void
}
```

**Details**

- Callbacks run one after the other and are awaited. The overall progress is split equally between callbacks, so `percent` of each callback is relative to itself.
- Overlapping `store.$sync()` calls share the in-flight run instead of starting a second one.
- The [offline plugin](../../data/offline.md#sync-order) registers a `sync` callback that replays queued mutations, then calls `syncCollection` for each collection. If you use it, you usually implement [`syncCollection`](#synccollection) instead.

**Example**

```ts
hook('sync', async ({ signal, setProgress, setCollectionSynced }) => {
  const collections = ['Todo', 'Project']
  for (const [index, name] of collections.entries()) {
    await pullChanges(name, { signal })
    setCollectionSynced(name)
    setProgress({ percent: (index + 1) / collections.length, message: `Synced ${name}` })
  }
})
```

**See also**: [`syncCollection`](#synccollection), [Offline](../../data/offline.md).

## syncCollection {#synccollection}

Called for each synced collection to pull remote changes into the local cache. The [offline plugin](../../data/offline.md) calls it after loading the local mirror of the collection.

**Type**

```ts
interface SyncCollectionPayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  /** Date of the last successful sync of this collection. */
  lastUpdatedAt?: Date
  /** Items loaded from local storage. */
  loadedItems: () => Item[]
  /** Store items fetched from the remote. */
  storeItems: (items: Item[]) => void
  /** Delete local items that no longer exist remotely. */
  deleteItems: (keys: Array<string | number>) => void
  /** Keep the existing pull cursor after a successful no-op pull. */
  skipCursor: () => void
}
```

**Details**

A common strategy:

1. Compare locally stored keys with keys that still exist on the backend, and call `deleteItems` for the missing ones.
2. Fetch records changed since `lastUpdatedAt` and pass them to `storeItems`.
3. Call `skipCursor()` when the pull was a no-op and the cursor must not move.

**Example**

```ts
hook('syncCollection', async ({ collection, lastUpdatedAt, loadedItems, storeItems, deleteItems }) => {
  const loadedKeys = loadedItems().map(item => collection.getKey(item)!)
  const { existingKeys, changed } = await fetch(`/api/${collection.name}/sync`, {
    method: 'POST',
    body: JSON.stringify({ keys: loadedKeys, since: lastUpdatedAt?.toISOString() }),
  }).then(r => r.json())

  deleteItems(loadedKeys.filter(key => !existingKeys.includes(key)))
  storeItems(changed)
})
```

**See also**: [Implement collection synchronization](../../data/offline.md#sync-collection), [`sync`](#sync).
