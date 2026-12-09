# Realtime hooks

Hooks that connect rstore to WebSockets, Server-Sent Events or any other realtime protocol. For the user-facing API and the full lifetime rules of subscriptions, see [Subscriptions](../../data/live.md). See the [hooks index](../hooks.md) for all hooks.

Subscription identity compares resolved options after store defaults and `resolveFindOptions` hooks, ignoring functions and client controls: `fetchPolicy`, `dedupe`, `experimentalGarbageCollection` and `fetchOptions` (including `autoRefresh`). `resultMode` remains part of identity. Equivalent reads retain the transport and callbacks; a metadata-driven read change reopens it. Collection changes, disabling and page removal still close subscriptions.

## subscribe {#subscribe}

Called when rstore needs to subscribe to a collection: plain `subscribe()` calls and the pages followed by a [live query](../../data/live.md#live-query).

**Type**

```ts
interface SubscribePayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  /** Unique ID of the subscription, reused by `unsubscribe`. */
  subscriptionId: string
  /** Target item key, including keyed live queries. */
  key?: string | number
  /** Resolved options, including defaults and `resolveFindOptions` changes. */
  findOptions: FindOptions
  /** Followed page index. Absent for keyed and unpaged live queries. */
  pageIndex?: number
  /** Publish a full server-computed result for the followed page. Live queries only. */
  setResult?: (result: unknown, options?: {
    meta?: PublicHookMeta
    version?: number | string
    fieldTimestamps?: FieldTimestamps | Array<FieldTimestamps | undefined>
  }) => 'applied' | 'stale' | 'inactive'
  /** Refetch the followed page. Live queries only. */
  refresh?: (options?: QueryRefreshOptions) => Promise<unknown>
  /** Report that the server ended this subscription. Live queries only. */
  end?: (options: { reason?: unknown, retry: boolean }) => void
}
```

**Details**

- `findOptions` is resolved when each subscription opens, using the current query metadata. A no-argument `subscribe()` also receives resolved options, including store `findDefaults` such as `pageSize`. Connectors can use it directly without calling `$resolveFindOptions`. The hook receives a detached copy, so mutating it cannot change the options retained for teardown.
- `key` is set for keyed subscriptions, including `liveQuery(q => q.first('1'))` and `subscribe(s => s('1'))`.
- Plain `subscribe()` subscriptions receive none of `setResult`, `refresh`, `end` and `pageIndex`.
- `setResult(result, { meta, version, fieldTimestamps })` publishes a server-computed result for the followed page without fetching. Pass raw rows directly; rstore clones, parses and writes them like a fetch result. It returns `'applied'` when accepted, `'stale'` for an older `version` and `'inactive'` when the subscription no longer owns its page. `meta` accepts public metadata only (`$`-prefixed fields are reserved) and `version` accepts a finite number or a serialized HLC string. See [connector callbacks](../../data/live.md#connector-callbacks) and [ordering server results](../../data/live.md#order-server-results).
- `refresh(options?)` refetches only the followed page: use it for invalidation notifications that carry no result. It always targets `pageIndex`, even if `options.pages` is passed. When items left the result without being deleted, call `refresh({ resultMode: 'responseRefs' })` to replace membership with the server response while keeping rows in the shared cache. Avoid `prune: true` for membership changes: it deletes rows from the shared cache even when other queries display them.
- `end({ reason, retry })` reports server termination and invalidates the callbacks of that subscription at once. With `retry: true`, rstore reopens with bounded backoff, then refreshes the page. See [server-ended subscriptions](../../data/live.md#server-ended-subscriptions).
- Refresh overrides (`payload.refresh({ ... })`, `query.refresh({ params })`) shape the loads of that page but never its subscription `findOptions`, so the subscription and its callbacks stay active.

**Example**

```ts
hook('subscribe', ({ collection, subscriptionId, findOptions, setResult, refresh, end }) => {
  const stop = socket.listen(collection.name, {
    onSnapshot: rows => setResult?.(rows, { meta: { totalCount: rows.length } }),
    onInvalidate: () => refresh?.(),
    onKickedOut: reason => end?.({ reason, retry: true }),
  })
  subscriptions.set(subscriptionId, stop)
})
```

**See also**: [`unsubscribe`](#unsubscribe), [Subscriptions](../../data/live.md), [confirmed results](../../data/query.md#confirmed-results).

## unsubscribe {#unsubscribe}

Called when rstore needs to unsubscribe from a collection.

**Type**

```ts
interface UnsubscribePayload {
  store: Store
  meta: CustomHookMeta
  collection: ResolvedCollection
  /** ID given to the matching `subscribe` call. */
  subscriptionId: string
  /** Item key used when opening this subscription. */
  key?: string | number
  /** Resolved options retained from opening this subscription. */
  findOptions: FindOptions
}
```

**Details**

Subscriptions retain the resolved key and options from opening, so teardown targets the same remote topic even if defaults, resolution hooks or query metadata changed since.

**Example**

```ts
hook('unsubscribe', ({ subscriptionId }) => {
  subscriptions.get(subscriptionId)?.()
  subscriptions.delete(subscriptionId)
})
```

**See also**: [`subscribe`](#subscribe), [Subscriptions](../../data/live.md#unsubscribe).

## WebSocket example {#websocket-example}

This plugin uses `subscribe` and `unsubscribe` to manage WebSocket topics, with a counter per topic. When the count reaches zero, it unsubscribes from the topic. Messages received from the server are written to the cache.

```ts
import { useWebSocket } from '@vueuse/core'

export default definePlugin({
  name: 'my-ws-plugin',

  setup({ hook }) {
    const ws = useWebSocket('/_ws')

    // How many active subscriptions use each topic
    const countPerTopic: Record<string, number> = {}

    hook('subscribe', (payload) => {
      const topic = payload.collection.meta?.websocketTopic
      if (!topic) {
        return
      }
      countPerTopic[topic] ??= 0
      // Subscribe to the topic on the first subscription only
      if (countPerTopic[topic] === 0) {
        ws.send(JSON.stringify({ type: 'subscribe', topic }))
      }
      countPerTopic[topic]++
    })

    hook('unsubscribe', (payload) => {
      const topic = payload.collection.meta?.websocketTopic
      if (!topic) {
        return
      }
      countPerTopic[topic] = Math.max(0, (countPerTopic[topic] ?? 1) - 1)
      // Unsubscribe once the last subscription is gone
      if (countPerTopic[topic] === 0) {
        ws.send(JSON.stringify({ type: 'unsubscribe', topic }))
      }
    })

    hook('init', ({ store }) => {
      watch(ws.data, (data: string) => {
        try {
          const { item } = JSON.parse(data) as { item?: any }
          const collection = item && store.$getCollection(item)
          if (!collection) {
            return
          }
          const key = collection.getKey(item)
          if (key == null) {
            throw new Error(`Key not found for collection ${collection.name}`)
          }
          // Write the pushed item to the cache
          store.$cache.writeItem({ collection, key, item })
        }
        catch (e) {
          console.error('Error parsing WebSocket message', e)
        }
      })
    })
  },
})
```

Prefer `setResult` on live queries over writing items directly when the server computes the result of a query.
