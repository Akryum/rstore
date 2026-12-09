# Monospace {#monospace}

The Monospace connector generates rstore collections from a [Monospace](https://docs.monospace.io) workspace and talks to its REST API at runtime. Collections, item types, primary keys and relations all come from the workspace schema, so there is nothing to declare by hand.

Pick the integration for your app:

- [Nuxt + Monospace](/plugins/nuxt-monospace): `@rstore/nuxt-monospace` module.
- [Vite + Monospace](/plugins/vite-monospace): `@rstore/vite-monospace` plugin.

Both wrap the framework-agnostic `@rstore/monospace` package, which also exposes the REST client and the rstore plugin for custom setups.

## Overview {#overview}

At build time the generator reads **two** sources from the workspace:

- The OpenAPI document (`GET /api/{workspace}/openapi`): response shapes and exposed collections.
- The schema metadata (`GET /api/{workspace}/schema/structure/sources`): every data source's collections, fields, relation constraints and indexes. It provides the true primary keys (primary indexes) and the real foreign key columns backing relations.

Both are required. Both can be loaded from local files instead, see [Offline schema generation](/plugins/monospace/offline-schema).

## Install {#install}

See [Nuxt + Monospace](/plugins/nuxt-monospace#install) or [Vite + Monospace](/plugins/vite-monospace#install).

## Options {#options}

The Nuxt module (config key `rstoreMonospace`) and the Vite plugin (`rstoreMonospace()`) accept the same options. The Vite plugin adds `dts`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `url` | `string` | | Monospace API URL. Required. |
| `workspace` | `string` | | Workspace slug. Required. |
| `project` | `string` | | Deprecated alias of `workspace` (Monospace renamed projects to workspaces). |
| `schemaApiKey` | `string` | | Build-time API key to load the OpenAPI document and schema metadata. Needs the `openApiSchema:read` and `dataModel:read` entitlements. Not emitted in generated runtime code. |
| `input` | `string` | | Local OpenAPI JSON file. Resolved from the project root. |
| `metadataInput` | `string` | | Local schema metadata snapshot JSON file. Resolved from the project root. |
| `runtimeApiKey` | `string` | | API key sent by the runtime client. **Emitted into client code.** |
| `cacheControl` | `'no-cache' \| 'no-store'` | not sent | `Cache-Control` request header of the runtime client. `'no-cache'` bypasses the Monospace server-side read cache (a few minutes). |
| `scopeId` | `string` | `'rstore-monospace'` | rstore plugin scope id of the generated collections. |
| `primaryKeys` | `Record<string, string \| string[]>` | | Primary key override per collection name, see [Generated schema](#generated-schema). |
| `dts` | `string \| boolean` | `'rstore-monospace.d.ts'` | Vite only. Declaration file path, or `false` to disable. |

::: warning
Keep `schemaApiKey` server-side. `runtimeApiKey` is part of the client bundle, so only use it for public, client-safe credentials.
:::

## Queries {#queries}

Monospace REST query options go straight into rstore find options:

```ts
const { data: todos } = await store.Todos.query(q => q.many({
  fields: ['id', 'title'],
  filter: {
    completed: { _eq: false },
  },
  sort: [{ title: { direction: 'asc' } }],
  limit: 20,
  offset: 0,
}))
```

`fields`, `filter`, `sort`, `limit` and `offset` are read from the top level of find options. Other Monospace query parameters go through `params`. rstore `pageIndex` and `pageSize` become `offset` and `limit` when no explicit Monospace pagination is given.

- Reads always send a field selection: `fields` defaults to `['*']` (Monospace 1.0 rejects reads without one). Aliases use the `responseName:sourceField` form.
- `sort` is sent in the Monospace object form (`sort[0][title][direction]=asc`). Field names (`'title'`, `'-title'` for descending) and the `{ title: 'desc' }` shorthand are normalized to it.
- rstore function filters (`filter: item => ...`) only filter the cache and are never sent.

::: tip
Monospace limits list responses to 100 items by default (`MONOSPACE_QUERY_LIMIT_DEFAULT`). Pass an explicit `limit` when you expect more.
:::

For relations, see [Relations and relational writes](/plugins/monospace/relations).

## Cached queries {#cached-queries}

Queries served from the rstore cache re-apply `filter`, `sort`, `limit` and `offset` locally, so repeated queries match what Monospace returns. These cases always fall back to a fetch:

- relational filters and `_some`/`_every`/`_none` quantifiers
- aliased `fields` and raw includes with aliases
- `filter`, a finite `limit`, or `offset` on includes
- sort `nulls` placement

## Mutations {#mutations}

- Create and update requests send `fields=*`: Monospace only returns written items when `fields` is set, and rstore needs them to update its cache.
- Composite primary keys cannot go in the URL path, so updates and deletes use filtered collection requests, for example `PATCH /api/{workspace}/items/OrderLines?filter[order_id][_eq]=1&filter[line][_eq]=2`. Key values come from the cached item, then the mutated item, then the generated `a::b` rstore key split in primary key order.
- `deleteMany` sends one `DELETE` with an `_in` filter (single primary key) or an `_or` filter over the key columns (composite).
- Collections with `meta.monospace.itemRoutes: false` (no `/{key}` item routes) use the same filtered requests.

The runtime calls these endpoints:

- `GET /api/{workspace}/items/{collection}`
- `GET /api/{workspace}/items/{collection}/{id}`
- `POST /api/{workspace}/items/{collection}`
- `PATCH /api/{workspace}/items/{collection}/{id}`
- `PATCH /api/{workspace}/items/{collection}` (filtered)
- `DELETE /api/{workspace}/items/{collection}/{id}`
- `DELETE /api/{workspace}/items/{collection}` (filtered)

## Generated schema {#generated-schema}

The generator produces rstore collections with:

- `getKey` functions from the true primary keys: the ordered columns of each collection's primary index, including composite and non-`id` keys.
- TypeScript item interfaces from the `*CollectionOutput` schemas. 64-bit integers are typed `string`, since Monospace returns them as decimal strings.
- Relations joined on the real foreign key columns, see [Relations](/plugins/monospace/relations).
- `meta.monospace`: `itemRoutes: false` for collections without `/{key}` routes, `operations` for collections serving only some operations (for example read-only extension connector collections), and `int64Fields`.

`primaryKeys` is an override only. A collection with no primary index and no override fails generation with an explicit error, since rstore cannot compute stable keys without one:

```ts
const options = {
  rstoreMonospace: {
    primaryKeys: {
      Articles: 'slug',
    },
  },
}
```

## REST client {#rest-client}

`@rstore/monospace` exports `createMonospaceRestClient(options)`, used by both integrations. Its options extend the workspace options (`workspace` or deprecated `project`):

| Option | Type | Description |
| --- | --- | --- |
| `url` | `string` | Monospace API URL. Required. |
| `workspace` | `string` | Workspace slug. Required unless `project` is set. |
| `apiKey` | `string` | API key sent with each request. |
| `fetch` | `(input, init?) => Promise<Response>` | Custom fetch, defaults to `globalThis.fetch`. |
| `cacheControl` | `'no-cache' \| 'no-store'` | `Cache-Control` header. |

The client exposes `readOne`, `readMany`, `createOne`, `createMany`, `updateOne`, `updateMany`, `deleteOne` and `deleteMany`. Item keys can be primitives or objects of key columns: `monospace.readOne('OrderLines', { order_id: 1, line: 2 })` reads through `?filter[...]&limit=1` and resolves to `null` when nothing matches.

`createMonospaceRstorePlugin(options)` builds the rstore plugin (scope `rstore-monospace` by default) from either `url` + `workspace` (+ `apiKey`, `cacheControl`) or an existing `client`.

## Extension points {#hooks}

The plugin is a `remote` category rstore [plugin](/guide/plugin/setup) registering these [hooks](/guide/plugin/hooks): `fetchFirst`, `fetchMany`, `fetchRelations`, `cacheFilterFirst`, `cacheFilterMany`, `createItem`, `createMany`, `updateItem`, `updateMany`, `deleteItem` and `deleteMany`. Add your own plugin to adjust requests or results; see [plugin ordering](/guide/plugin/setup).

## Limitations {#limitations}

- Monospace ignores `aggregate` and `groupBy` and has no documented realtime API, so neither is available.
- Relation fields referencing schemas that are not exposed collections are typed `any` and are not generated as relations. Metadata relations whose field is missing from the OpenAPI document are ignored.
- Generation fails with explicit errors when the OpenAPI document and the metadata disagree (missing collection or relation field, mismatched targets). Regenerate the snapshot when the workspace schema changes.

## See also {#see-also}

- [Relations and relational writes](/plugins/monospace/relations)
- [Offline schema generation](/plugins/monospace/offline-schema)
- [Forms](/guide/data/form)
- Monospace [API overview](https://docs.monospace.io/en/developer/api/overview) and [OpenAPI spec](https://docs.monospace.io/en/reference/api-reference/openapi-spec)
