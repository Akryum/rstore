# Realtime protocol

The realtime plugin of [`@rstore/nuxt-drizzle`](../nuxt-drizzle.md) talks to the server over a single WebSocket using JSON text frames. The protocol is small enough that you can re-implement the server end on a different stack (a Go/Rust service, an edge worker, a standalone Node server, etc.) and still use the built-in client by pointing [`ws.clientEndpoint`](./configuration.md#ws-clientendpoint) at it.

For the Nuxt-side setup (`ws` option, Pub/Sub, publishing, per-peer narrowing), see [Realtime](./realtime.md).

## Connection

- **Transport**: a single WebSocket connection per tab.
- **URL**: `ws.clientEndpoint` if set, otherwise `ws.apiPath` resolved against the current origin (so `ws://` / `wss://` is chosen automatically).
- **Subprotocol**: none — the client does not negotiate a subprotocol.
- **Encoding**: all application messages are UTF-8 JSON strings, with the exception of the heartbeat frames (see below).

## Heartbeat

While the connection is open, the client sends the literal text frame every [`ws.heartbeatInterval`](./configuration.md#ws-heartbeatinterval) milliseconds (default `10000`):

```
ping
```

The server **must** reply with the literal text frame:

```
pong
```

These two frames are not JSON — they are the raw strings `ping` and `pong`. The client ignores incoming `pong` frames (they are only used by `@vueuse/core`'s `useWebSocket` to detect a dead connection and trigger reconnect).

## Reconnection

The client uses `@vueuse/core`'s `autoReconnect`. On each successful reconnect it:

1. Resends every currently active subscription as a fresh `subscribe` message.
2. Triggers `realtimeReconnectEventHook` from `@rstore/vue`, which causes all live queries to call `refresh()` (this recovers updates missed while offline).

A custom server does not need to persist anything across reconnects — the client is authoritative about which subscriptions are active.

## Handshake: init frame and acknowledgement {#handshake}

Immediately after the socket opens (and again on every reconnect), the client sends a one-off frame announcing its stable per-tab id and the protocol version it speaks:

```json
{ "init": { "clientId": "f3d3c0cb-1e9e-4d35-9b6a-3b4a2c0ed77d", "v": 2 } }
```

The server stores the id on the peer so it can **skip forwarding an update** back to the peer that caused it, see [Skip-self echo suppression](#skip-self-echo-suppression). The `clientId` is also sent on every REST and batch request as the `X-Rstore-Client-Id` header. The built-in server also reads that header from the WebSocket upgrade request, in which case the peer is bound without waiting for an `init` frame.

The built-in server answers with an acknowledgement frame:

```json
{ "init": { "ok": true, "v": 2 } }
```

The client holds outgoing mutations until it receives the acknowledgement (with a built-in timeout), so the origin id is registered before any echo can arrive. If the client announces a version the server does not support, the server sends `{ "init": { "ok": false, "error": "unsupported-version", "v": 2 } }` and closes the socket. The client then logs the error and stops reconnecting. Frames without `v` are treated as protocol version 1.

A custom server that does not care about echo suppression can ignore `init` frames, but replying with `{ "init": { "ok": true, "v": 2 } }` avoids the client waiting for its handshake timeout before sending mutations.

## Client → Server: subscription messages {#subscription-messages}

Subscription management is driven entirely by the client. Every `liveQuery` / explicit `subscribe` call emits a JSON frame shaped like:

```ts
interface ClientMessage {
  subscription: SubscriptionMessage
}

interface SubscriptionMessage {
  action: 'subscribe' | 'unsubscribe'
  /** Collection name — matches the exported variable name in the Drizzle schema. */
  collection: string
  /** Primary key (or composite key as `"a::b"`) when subscribing to a single item. */
  key?: string | number
  /** Optional filter, same JSON shape as the `where` option of `query()`. */
  where?: RstoreDrizzleCondition
}
```

Example — subscribe to all published `posts`:

```json
{
  "subscription": {
    "action": "subscribe",
    "collection": "posts",
    "where": { "operator": "eq", "field": "published", "value": true }
  }
}
```

Example — subscribe to a single todo:

```json
{
  "subscription": {
    "action": "subscribe",
    "collection": "todos",
    "key": "42"
  }
}
```

Example — unsubscribe (same shape as the original subscribe, with `action: 'unsubscribe'`):

```json
{
  "subscription": {
    "action": "unsubscribe",
    "collection": "todos",
    "key": "42"
  }
}
```

The client deduplicates subscriptions locally using a subscription id built from `collection | key | where`. A given `(collection, key, where)` tuple is only sent to the server once, even if multiple components subscribe to it. The matching `unsubscribe` is only emitted when the last subscriber is torn down.

### Matching semantics

A server implementation should only deliver an update frame to a peer when **all** of these are true for at least one of that peer's active subscriptions:

- `subscription.collection === update.collection`
- `subscription.key == null` **or** `subscription.key === update.key`
- `subscription.where == null` **or** the `where` filter accepts the update:
  - `created` and `deleted` frames: the `record` satisfies the filter (`deleted` frames carry the pre-delete row).
  - `updated` frames: the new **or** the previous record satisfies the filter — a subscriber whose filter matched the pre-update record still holds it and must be told the record left the filter. When the previous record is unknown (e.g. a custom `publishRstoreDrizzleRealtimeUpdate` call without `previousRecord`), deliver the frame unconditionally and let the client-side filter decide.

The `where` payload uses the same JSON operator tree as client-side queries (see [`RstoreDrizzleCondition`](https://github.com/Akryum/rstore/blob/main/packages/nuxt-drizzle/src/runtime/utils/types.ts)).

::: tip Helpers
The types and helpers needed to build a compatible server (or a non-Vue client) are exposed as a dedicated, zero-runtime-dependency entry point:

```ts
import type {
  ClientInitMessage,
  RstoreDrizzleCondition,
  SubscriptionMessage,
  SubscriptionUpdateMessage
} from '@rstore/nuxt-drizzle/realtime'
import {
  filterWhere, // matches a record against a `where` subscription filter
  getSubscriptionId, // canonical subscription id used for de-duplication
  normalizeSubscriptionKey // stringifies a subscription key for safe comparison
} from '@rstore/nuxt-drizzle/realtime'
```

This subpath pulls in no Nuxt / Vue / Drizzle runtime, so it is safe to import from a standalone Node, Bun, Deno, or edge service.
:::

## Server → Client: update messages {#server-client-update-messages}

When the server wants to push a change to a peer, it sends a JSON frame:

```ts
interface ServerMessage {
  update: SubscriptionUpdateMessage
}

interface SubscriptionUpdateMessage {
  collection: string
  type: 'created' | 'updated' | 'deleted'
  /** The full row, as returned by a matching `SELECT *`. Required for all types, including `deleted`. */
  record: Record<string, unknown>
  /**
   * Primary key value (stringified; composite keys joined with `::`).
   * Required for `updated` and `deleted`. Undefined / omitted for `created`.
   */
  key?: string
  /**
   * Optional client id of the peer that triggered the mutation. When set,
   * the realtime handler skips sending the update back to the peer whose
   * `init.clientId` matches.
   */
  originClientId?: string
  /** Per-field causal timestamps (HLC) used by the client to merge concurrent writes. */
  fieldTimestamps?: Record<string, unknown>
  /** Causal timestamp of a `deleted` event; records a tombstone client-side. */
  deletedAt?: unknown
}
```

`fieldTimestamps` and `deletedAt` are optional. The built-in server also supports a batched frame, `{ "updates": [SubscriptionUpdateMessage, ...] }`, which the client applies one by one; a custom server can use either shape.

A server that refuses a subscription (the built-in server does so from the `realtime.authorize` hook or for a collection outside the allow-list) answers with:

```json
{ "subscription": { "action": "rejected", "collection": "todos", "key": "42", "reason": "Forbidden" } }
```

Example — row created:

```json
{
  "update": {
    "collection": "todos",
    "type": "created",
    "record": { "id": 42, "title": "Ship the docs", "completed": false }
  }
}
```

Example — row deleted:

```json
{
  "update": {
    "collection": "todos",
    "type": "deleted",
    "key": "42",
    "record": { "id": 42, "title": "Ship the docs", "completed": true }
  }
}
```

On receipt, the client reacts as follows:

| `type`    | Action on the normalized cache                                                    |
| --------- | --------------------------------------------------------------------------------- |
| `created` | `store.$cache.writeItem({ collection, key: collection.getKey(record), item: record })` |
| `updated` | same as `created` (upsert by key)                                                 |
| `deleted` | `store.$cache.deleteItem({ collection, key })`                                    |

Because the `created` / `updated` branches both derive the key from `record` via the collection's `getKey` function, a custom server only needs to send a complete `record` for those types. For `deleted`, include both `record` and `key` — the key is the authoritative identifier and `record` is kept for consistency and for future hook payloads.

## Skip-self echo suppression <Badge text="New in v0.9" /> {#skip-self-echo-suppression}

When a mutation originates from a specific tab, the server generally shouldn't send the resulting `update` frame back to that same tab — the client has already applied the optimistic / confirmed change and doesn't need the echo (which would otherwise cause a brief re-render flash).

The built-in client and server cooperate as follows:

1. The client generates a stable `clientId` per tab (UUID) and sends it once on `OPEN` inside an `init` frame.
2. The same id is sent on every REST + batch request as the `X-Rstore-Client-Id` header.
3. The built-in `publish-hooks` plugin reads the header and passes it to `publishRstoreDrizzleRealtimeUpdate` as `originClientId`.
4. The WebSocket handler stores each peer's `clientId` and skips forwarding any update whose `originClientId` matches.

If you publish updates yourself (for example from a bulk Drizzle query), pass `originClientId` through manually to keep the behavior:

```ts
publishRstoreDrizzleRealtimeUpdate({
  collection: tables.todos,
  type: 'updated',
  record: todo,
  originClientId: getHeader(event, 'x-rstore-client-id') ?? undefined,
})
```

## Composite primary keys

When a collection has a composite primary key (multiple columns marked as primary), keys are serialized by joining the string values of each primary column with `::`, in the order they appear in `collection.meta.primaryKeys`.

For example, a `teamsToUsers` collection with primary keys `['teamId', 'userId']` and row `{ teamId: 7, userId: 42 }` yields the key `"7::42"`. The client uses the same rule in `collection.getKey`, so `update.key` must match exactly.

## Errors

Besides the `init` failure and `rejected` frames above, the client does not act on any error frame format. If a peer sends invalid JSON or a frame the client cannot handle, it logs `[Realtime] Failed to handle websocket message` and keeps the connection open. A custom server is free to close the socket on protocol violations — the client will auto-reconnect and resubscribe.

## Minimal custom server checklist

To be compatible with the built-in client, a custom realtime server must:

1. Accept WebSocket connections at the URL the client connects to (matches [`ws.clientEndpoint`](./configuration.md#ws-clientendpoint)).
2. Reply to `ping` text frames with `pong`.
   Optionally acknowledge `init` frames with `{ "init": { "ok": true, "v": 2 } }`.
3. Parse incoming JSON frames and maintain per-connection subscriptions keyed by `collection`, `key`, and `where`. **Coerce `subscription.key` to a string on receipt** so strict comparisons against publisher-emitted string keys don't silently miss (`"42" !== 42`).
4. Optionally honor the `init` frame (`{ init: { clientId, v } }`) to implement [skip-self echo suppression](#skip-self-echo-suppression) — if a peer's `clientId` matches the `originClientId` on an update, skip that peer.
5. Whenever the underlying data changes, push JSON `{ "update": { collection, type, record, key?, originClientId? } }` frames to every peer with at least one matching subscription.
6. Clean up subscriptions when the connection closes.

## Running outside Nuxt / Nitro {#running-outside-nuxt-nitro}

Everything you need to build a standalone realtime server — the protocol types, the `where`-filter evaluator, and the Pub/Sub primitives — is exported from the `@rstore/nuxt-drizzle/realtime` subpath (also available as `@rstore/drizzle/realtime` for apps that do not use Nuxt). This entry point pulls in **no Nuxt, Nitro, Vue, Drizzle, H3, or crossws runtime**, so it works in plain Node, Bun, Deno, Cloudflare Workers, etc.

```ts
import type {
  PubSub,
  RstoreDrizzleCondition,
  RstoreDrizzlePubSub,
  RstoreDrizzlePubSubChannels,
  SubscriptionMessage,
  SubscriptionUpdateMessage
} from '@rstore/nuxt-drizzle/realtime'
import {
  createMemoryPubSub,
  filterWhere,
  getPubSub,
  getSubscriptionId,
  setPubSub,
  usePeerPubSub
} from '@rstore/nuxt-drizzle/realtime'
```

All symbols behave exactly like their Nitro auto-imported counterparts — `setPubSub` is the non-prefixed form of `setRstoreDrizzlePubSub`, and the in-memory instance returned by `createMemoryPubSub()` is the same one installed by default inside Nuxt.

### Example — standalone WebSocket server (Node / `ws`)

The skeleton below speaks the full protocol against any `ws`-compatible WebSocket server. Drop in your own database change source where marked, and the built-in client (pointed at this service via [`ws.clientEndpoint`](./configuration.md#ws-clientendpoint)) will receive live updates.

```ts
import type {
  ClientInitMessage,
  RstoreDrizzlePubSub,
  SubscriptionMessage,
  SubscriptionUpdateMessage
} from '@rstore/nuxt-drizzle/realtime'
// realtime-server.ts
import {
  createMemoryPubSub,
  filterWhere,
  getSubscriptionId,
  normalizeSubscriptionKey,
  setPubSub,
  usePeerPubSub
} from '@rstore/nuxt-drizzle/realtime'
import { WebSocketServer } from 'ws'

// Swap with a Redis / NATS / Postgres implementation for multi-node setups.
const pubsub: RstoreDrizzlePubSub = createMemoryPubSub()
setPubSub(pubsub)

const wss = new WebSocketServer({ port: 3001 })

// Must match the SQL dialect configured in `drizzle.config.ts`
// (only affects case-insensitive `like` / `ilike` matching).
const DIALECT = 'sqlite'

wss.on('connection', (socket) => {
  const peerId = crypto.randomUUID()
  const peerPubSub = usePeerPubSub(peerId)
  const subscriptions = new Map<string, SubscriptionMessage>()
  let clientId: string | undefined
  let off: (() => void) | undefined

  socket.on('message', (raw) => {
    const text = raw.toString('utf8')

    // Heartbeat
    if (text === 'ping') {
      socket.send('pong')
      return
    }

    let message: { subscription?: SubscriptionMessage, init?: ClientInitMessage }
    try {
      message = JSON.parse(text)
    }
    catch {
      return
    }

    // Client id handshake used for skip-self echo suppression.
    if (message.init?.clientId) {
      clientId = message.init.clientId
      return
    }

    const sub = message.subscription
    if (!sub)
      return

    // Normalize the key to a string — publishers always emit string keys.
    const normalized: SubscriptionMessage = {
      ...sub,
      key: sub.key != null ? normalizeSubscriptionKey(sub.key) : undefined,
    }
    const id = getSubscriptionId(normalized)

    if (sub.action === 'subscribe' && !subscriptions.has(id)) {
      subscriptions.set(id, normalized)
      // Attach a single pubsub listener per peer and match against the
      // peer's subscription map in memory.
      if (!off) {
        off = peerPubSub.subscribe('update', (update) => {
          if (update.originClientId && clientId && update.originClientId === clientId)
            return

          let matched = false
          for (const s of subscriptions.values()) {
            if (s.collection !== update.collection)
              continue
            if (s.key != null && s.key !== update.key)
              continue
            if (s.where && !filterWhere(update.record, s.where, DIALECT))
              continue
            matched = true
            break
          }
          if (!matched)
            return

          socket.send(JSON.stringify({ update } satisfies { update: SubscriptionUpdateMessage }))
        })
      }
    }
    else if (sub.action === 'unsubscribe') {
      subscriptions.delete(id)
      if (subscriptions.size === 0 && off) {
        off()
        off = undefined
      }
    }
  })

  socket.on('close', () => {
    if (off)
      off()
    peerPubSub.unsubscribeAll()
  })
})

// Wherever your database changes happen, publish through the pub/sub.
// The payload matches `RstoreDrizzleRealtimePayload`.
export function publishUpdate(update: SubscriptionUpdateMessage) {
  pubsub.publish('update', update)
}
```

In your Nuxt app, just point the client at it:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-drizzle'],
  rstoreDrizzle: {
    ws: {
      clientEndpoint: 'wss://realtime.example.com',
    },
  },
})
```

::: tip Hooks stay Nitro-only
The `realtime.filter` hook, `publishRstoreDrizzleRealtimeUpdate`, and `hooksForTable` rely on the generated collection metadata and the H3 peer object, so they are only available as Nitro server auto-imports. A standalone server is expected to enforce permissions inline (typically inside the `subscribe` handler shown above, before forwarding the `update` frame to the socket). If it narrows a frame's `record` for one socket, it must narrow that frame's `fieldTimestamps` to the same keys — otherwise the client merges a newer stamp for a field it did not receive and erases its cached value.
:::

## See also

- [Realtime](./realtime.md), for Nuxt-side setup, Pub/Sub and publishing
- [Configuration: `ws`](./configuration.md#ws)
- [Subscriptions guide](../../guide/data/live.md)
