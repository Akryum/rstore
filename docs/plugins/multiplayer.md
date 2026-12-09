# Multiplayer {#multiplayer}

Multiplayer adds presence (who is in a room, which field they edit, where their text cursor is) and live form field updates to rstore forms. It is split in two Nuxt modules:

- [`@rstore/nuxt-multiplayer`](/plugins/multiplayer-client): client composables and components. Requires [`@nuxt/ui`](https://ui.nuxt.com).
- [`@rstore/nuxt-multiplayer-server`](/plugins/multiplayer-server): a reference WebSocket server (Nitro + crossws) that relays frames between the peers of a room.

Both packages are pre-1.0 (`0.x`), so expect API changes between releases. The client does not depend on the server module: it speaks a small JSON protocol over any WebSocket endpoint.

## Overview {#overview}

Multiplayer relays **form field changes** between peers, on top of rstore's [forms](/guide/data/form). Concurrent edits of the same field are resolved by the form [rebase](/guide/data/form#rebasing-and-conflicts-for-collaboration) and the [CRDT helpers](/plugins/crdt), not by the server, which only fans frames out.

1. Peer A joins the room with a `multiplayer:presence` frame, which the server relays to the other peers.
2. A form field changes on peer A, which sends a `multiplayer:update` frame with the changed values.
3. Each other peer merges the update into its base item and calls [`form.$rebase()`](/guide/data/form#rebasing-and-conflicts-for-collaboration) so local edits are kept.

## Quick start {#quick-start}

1. Install both modules and register them:

::: code-group

```sh [npm]
npm install @rstore/nuxt-multiplayer @rstore/nuxt-multiplayer-server
```

```sh [pnpm]
pnpm add @rstore/nuxt-multiplayer @rstore/nuxt-multiplayer-server
```

:::

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: [
    '@nuxt/ui',
    '@rstore/nuxt-multiplayer',
    '@rstore/nuxt-multiplayer-server',
  ],

  runtimeConfig: {
    public: {
      wsEndpoint: '/api/rstore-multiplayer/ws',
    },
  },
})
```

2. Register an authorization hook in a Nitro plugin, see [server hooks](/plugins/multiplayer-server#hooks).

3. Create a channel and sync a form:

```vue [CollabEditor.vue]
<script lang="ts" setup>
const props = defineProps<{ id: string }>()
const store = useStore()
const form = await store.Documents.updateForm(props.id)

const channel = useRstoreMultiplayerChannel({ roomId: `documents:${props.id}` })
const title = useRstoreMultiplayerTextField({ field: 'title', channel })

useRstoreMultiplayerForm({
  form,
  channel,
  trackedFields: ['title'],
  getBaseValue: () => store.Documents.peekFirst(props.id),
})

onMounted(() => channel.joinRoom())
</script>

<template>
  <RstoreMultiplayerPresenceList :user="channel.user" :peers="channel.peers" />
  <input v-model="form.title" @focus="title.onFocus" @blur="title.onBlur" @keyup="title.onCursorEvent" @click="title.onCursorEvent">
</template>
```

## Protocol {#protocol}

Frames are JSON objects sent as WebSocket text messages. Every frame carries the `roomId` and the connection-scoped `clientId` (one per channel instance, so two tabs of one user are two peers).

| `type` | Fields | Sent when |
| --- | --- | --- |
| `multiplayer:presence` | `roomId`, `user`, `clientId`, `field?`, `cursor?` | Joining, focus or cursor changes, heartbeat. |
| `multiplayer:update` | `roomId`, `data`, `userId`, `clientId` | Form fields changed. `data` holds the new values. |
| `multiplayer:leave` | `roomId`, `userId`, `clientId` | Leaving or closing. |

`user` is `{ id, name, color }`. `cursor` is `{ start, end, direction }`.

## See also {#see-also}

- [Client: `@rstore/nuxt-multiplayer`](/plugins/multiplayer-client)
- [Server: `@rstore/nuxt-multiplayer-server`](/plugins/multiplayer-server)
- [CRDT and HLC helpers](/plugins/crdt)
- [Forms](/guide/data/form)
