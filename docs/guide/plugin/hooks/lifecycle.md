# Lifecycle hooks

Hooks that run when the store is created, when modules resolve and when the cache is disposed. See the [hooks index](../hooks.md) for all hooks.

## init {#init}

Called once, when the store is created, after plugins were set up. Use it to start long-lived work that needs the store, such as opening a connection.

**Type**

```ts
interface InitPayload {
  store: Store
  meta: CustomHookMeta
}
```

**Details**

Callbacks are awaited: the store is not ready until they finish.

**Example**

```ts
hook('init', async ({ store }) => {
  await connectRealtime(store)
})
```

**See also**: [`dispose`](#dispose), [Plugin setup](../setup.md).

## moduleResolved {#moduleresolved}

Called when a [module](../../data/module.md) of the store was resolved.

**Type**

```ts
interface ModuleResolvedPayload {
  store: Store
  /** The resolved module, with its exposed API and state. */
  module: ResolvedModule
}
```

**Details**

The module name is available on `module.$module`. There is no `meta` in this payload.

**Example**

```ts
hook('moduleResolved', ({ module }) => {
  console.log(`module ${module.$module} resolved`)
})
```

**See also**: [Modules](../../data/module.md#onresolve).

## dispose {#dispose}

Called once when the cache that owns the store is disposed. Use it to release resources acquired by your plugin (sockets, timers, listeners).

**Type**

```ts
interface DisposePayload {
  /** Store whose cache resources are being released. */
  store: Store
}
```

**Details**

- The hook is synchronous.
- Every callback runs even when another one throws: the first error is rethrown after all callbacks ran.
- There is no `meta` in this payload.

**Example**

```ts
hook('dispose', () => {
  socket.close()
})
```

**See also**: [`init`](#init).
