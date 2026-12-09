# Multiplayer Client {#multiplayer-client}

> Prerequisite: [Multiplayer](/plugins/multiplayer).

`@rstore/nuxt-multiplayer` provides composables and components to share presence and form edits through a WebSocket room. It depends on `@nuxt/ui` and registers its composables as auto-imports and its components without a path prefix.

## Install {#install}

::: code-group

```sh [npm]
npm install @rstore/nuxt-multiplayer
```

```sh [pnpm]
pnpm add @rstore/nuxt-multiplayer
```

:::

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@rstore/nuxt-multiplayer'],
})
```

The module has no options (config key `rstoreNuxtUiMultiplayer`).

## useRstoreMultiplayerChannel() {#useRstoreMultiplayerChannel}

Opens a WebSocket connection and tracks the peers of one room. Stops with its effect scope: it sends a `leave` frame and closes the socket, also on `beforeunload`.

- **Options**

  | Option | Type | Default | Description |
  | --- | --- | --- | --- |
  | `roomId` | `string` | | Room to join. Required. |
  | `endpoint` | `string` | `runtimeConfig.public.wsEndpoint` | WebSocket URL or path. |
  | `user` | `Partial<MultiplayerUser>` | random | Local user `{ id, name, color }`. Missing fields get a random id, a `User XXXX` name and a palette color. |
  | `heartbeatInterval` | `number` | `5000` | Ms between presence frames while the socket is open. |
  | `stalePeerTimeout` | `number` | `15000` | Ms without a frame before a peer is dropped. |
  | `colors` | `readonly string[]` | built-in palette | Palette for the generated user color. |

- **Returns**

  | Property | Description |
  | --- | --- |
  | `user` | Local `MultiplayerUser`. |
  | `clientId` | Connection-scoped id. Own frames echoed back are ignored by it. |
  | `peers` | `ComputedRef<MultiplayerPeer[]>`, one per remote connection (two tabs of a user give two peers). |
  | `presenceUsers` | Peers deduplicated by user id, keeping the most recently seen. |
  | `remoteUpdate` | Ref holding the latest remote update payload. |
  | `status` | WebSocket status from VueUse (`'OPEN'`, `'CONNECTING'`, `'CLOSED'`). |
  | `joinRoom()` / `leaveRoom()` | Send a presence / leave frame. |
  | `sendUpdate(update)` | Send a `multiplayer:update` frame. |
  | `setFocusedField(field?)` / `clearFocus()` | Publish which field the user edits. |
  | `setTextCursor(field, cursor)` | Publish a text cursor `{ start, end, direction }`. |
  | `rebaseTextCursor(field, previous, next)` | Move local and peer cursors through a text change. |

- **Details** The socket auto-reconnects and re-announces presence when it opens. Timers only run in the browser. The endpoint comes from `runtimeConfig.public.wsEndpoint` unless `endpoint` is set.

## useRstoreMultiplayerForm() {#useRstoreMultiplayerForm}

Connects an rstore [form](/guide/data/form) to a channel: local `$onChange` changes are sent as updates, remote updates are merged into the base item and applied with `form.$rebase()`. Local focused text cursors are preserved through the rebase.

- **Options**

  | Option | Type | Description |
  | --- | --- | --- |
  | `form` | form object | Form with `$rebase`, `$onChange` and `$opLog`. Required. |
  | `channel` | `RstoreMultiplayerChannel` | Channel from `useRstoreMultiplayerChannel`. Required. |
  | `getBaseValue` | `() => TData \| null \| undefined` | Current base item the remote update is merged into. Required. |
  | `setBaseValue` | `(value, { update, changedFields }) => void` | Persist the merged base, for example into the cache. |
  | `trackedFields` | `readonly TField[]` | Allowlist of fields accepted from remote peers and re-broadcast. Strongly recommended. |
  | `getTextFieldElement` | `(field) => HTMLInputElement \| HTMLTextAreaElement \| null` | Lets the composable restore the selection of the focused text field after a rebase. |

- **Returns** `broadcastCurrentState()` sends every tracked field. `undoAndSync()` and `redoAndSync()` run `form.$opLog.undo()` / `redo()` then broadcast the result once.

::: warning
Remote peers are untrusted. Updates are stripped of prototype-polluting keys, and without `trackedFields` any field name is accepted. Always set `trackedFields`.
:::

## useRstoreMultiplayerField() {#useRstoreMultiplayerField}

Returns `{ onFocus, onBlur }` to bind on any input. Focus publishes the field through the channel. Blur clears it on the next tick unless another field took focus.

- **Options** `field` (`MaybeRefOrGetter<TField>`) and `channel`.

## useRstoreMultiplayerTextField() {#useRstoreMultiplayerTextField}

Same as `useRstoreMultiplayerField()` for `<input>` and `<textarea>`, plus `onCursorEvent` that publishes the selection (`start`, `end`, `direction`). Bind it to `keyup`, `click`, `select` or any event that moves the caret.

## RstoreMultiplayerPresenceList {#RstoreMultiplayerPresenceList}

Lists the local user and the peers, one entry per user.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `user` | `MultiplayerUser` | | Local user, shown with `(you)`. |
| `peers` | `MaybeRefOrGetter<MultiplayerPeer[]>` | | Peers to list. |
| `emptyLabel` | `string` | `'No other people connected yet.'` | Text shown with no peers. |
| `showField` | `boolean` | `true` | Show `(editing field)` next to a peer. |

## RstoreMultiplayerTextCursorOverlay {#RstoreMultiplayerTextCursorOverlay}

Client-only component drawing peers' carets and selections over an `<input>` or `<textarea>`. Place it inside a `position: relative` container that wraps the field.

| Prop | Type | Description |
| --- | --- | --- |
| `container` | `HTMLElement \| null` | Positioned element wrapping the field. |
| `target` | `HTMLInputElement \| HTMLTextAreaElement \| null` | Field the cursors are drawn on. |
| `peers` | `MaybeRefOrGetter<MultiplayerPeer[]>` | Peers to draw. Only those whose `field` equals the prop below are shown. |
| `field` | `string` | Field name this overlay represents. |

## Extension points {#hooks}

There are no module options or hooks. Customize behavior through the composable options (`colors`, `user`, `trackedFields`, `setBaseValue`) and by authorizing and filtering frames on the [server](/plugins/multiplayer-server#hooks).

## See also {#see-also}

- [Multiplayer overview](/plugins/multiplayer)
- [Multiplayer server](/plugins/multiplayer-server)
- [Form rebasing and conflicts](/guide/data/form#rebasing-and-conflicts-for-collaboration)
