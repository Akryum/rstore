# Multiplayer Server {#multiplayer-server}

> Prerequisite: [Multiplayer](/plugins/multiplayer).

`@rstore/nuxt-multiplayer-server` is a reference realtime server for [`@rstore/nuxt-multiplayer`](/plugins/multiplayer-client). It mounts a Nitro WebSocket handler (crossws) that groups connections into rooms and relays presence, update and leave frames to the other members. It stores nothing: persist data through your normal rstore mutations.

## Install {#install}

::: code-group

```sh [npm]
npm install @rstore/nuxt-multiplayer-server
```

```sh [pnpm]
pnpm add @rstore/nuxt-multiplayer-server
```

:::

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: ['@rstore/nuxt-multiplayer-server'],

  rstoreMultiplayerServer: {
    allowedOrigins: ['https://app.example.com'],
  },
})
```

The module enables Nitro's experimental WebSocket support (`nitro.experimental.websocket`) and mounts the handler on `endpoint`.

## Options {#options}

Config key `rstoreMultiplayerServer`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `endpoint` | `string` | `'/api/rstore-multiplayer/ws'` | Route the WebSocket handler is mounted on. Point the client `wsEndpoint` at it. |
| `maxRoomSize` | `number` | `100` | Max peers per room. Further joins are silently rejected. |
| `maxMessageBytes` | `number` | `16384` | Max frame size. Larger frames are dropped, the connection stays open. |
| `rateLimit` | `{ capacity, refillPerSecond } \| false \| null` | `{ capacity: 60, refillPerSecond: 30 }` | Per-peer token bucket. Frames over the limit are dropped. `false` or `null` disables it. |
| `allowedOrigins` | `string[] \| false` | same-origin only | Origins accepted at upgrade time. The `Origin` host must match the request `Host`, or be listed. `false` disables the check. Requests without an `Origin` header are accepted. |

## Server hooks {#hooks}

Hooks live in a singleton, `rstoreMultiplayerServerHooks`, auto-imported in Nitro. Register them in a Nitro plugin. `hook(name, handler)` returns an unregister function.

::: warning
Without a `multiplayer.authorize` handler, any client that can reach the endpoint may join any room. The server logs a warning once.
:::

```ts [server/plugins/multiplayer.ts]
export default defineNitroPlugin(() => {
  rstoreMultiplayerServerHooks.hook('multiplayer.authorize', async ({ peer, roomId, reject, setUserId }) => {
    const session = await getSessionFromRequest(peer.request)
    if (!session || !(await canEditRoom(session.userId, roomId))) {
      return reject('forbidden')
    }
    setUserId(session.userId)
  })

  rstoreMultiplayerServerHooks.hook('multiplayer.filter', ({ message, reject }) => {
    if (message.type === 'multiplayer:update' && !isAllowedUpdate(message.data)) {
      reject()
    }
  })
})
```

### multiplayer.authorize {#authorize}

Runs the first time a peer sends a frame for a room, before it joins.

- `peer`, `roomId`: the connection and the room.
- `reject(reason?)`: refuse entry. The frame is dropped silently.
- `setUserId(userId)`: bind a verified user id to the connection. Every following frame is stamped with it, overwriting client-supplied `userId` / `user.id`, so peers cannot impersonate others. Without it, the first client-supplied id is trusted.

A handler that throws rejects the join.

### multiplayer.filter {#filter}

Runs on every inbound frame before it is broadcast.

- `peer`, `roomId`, `message`: the connection, room and parsed frame.
- `reject()`: drop the frame, for field-level ACLs or spam control.

A handler that throws drops the frame. Handlers run in registration order and are awaited.

## Behavior {#behavior}

- Frames are broadcast to the other peers of the room, not back to the sender.
- When a connection closes, the server broadcasts a synthesized `multiplayer:leave` so peers drop its presence at once.
- Peer identity (`userId`, `clientId`) is bound on the first frame and enforced afterwards.

## See also {#see-also}

- [Multiplayer overview](/plugins/multiplayer)
- [Multiplayer client](/plugins/multiplayer-client)
