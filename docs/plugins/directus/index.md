# Directus {#directus}

The Directus connector generates rstore collections from a [Directus](https://directus.io/docs/) instance and talks to it through the Directus SDK at runtime. Collections, item types, primary keys, singletons and alias relations are introspected at build time.

Pick the integration for your app:

- [Nuxt + Directus](/plugins/nuxt-directus): `@rstore/nuxt-directus` module.
- [Vite + Directus](/plugins/vite-directus): `@rstore/vite-directus` plugin.

Both wrap the framework-agnostic `@rstore/directus` package.

## Overview {#overview}

At build time the generator uses an admin token to read Directus collections, fields and relations (`readCollections`, `readFieldsByCollection`, `readRelations`). Collections starting with `directus_` and collections without a schema (folders) are skipped. The token is only used at build time.

## Options {#options}

The Nuxt module (config key `rstoreDirectus`) and the Vite plugin (`rstoreDirectus()`) accept the same options. The Vite plugin adds `dts`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `url` | `string` | | Directus API URL. Required: generation is skipped (Nuxt) or throws (Vite) without it. |
| `adminToken` | `string` | | Admin token for build-time introspection. Required, same as `url`. Never emitted in runtime code. |
| `scopeId` | `string` | `'rstore-directus'` | rstore plugin scope id of the generated collections. |
| `dts` | `string \| boolean` | `'rstore-directus.d.ts'` | Vite only. Declaration file path, or `false` to disable. |

::: warning
Keep the admin token server-side. Do not expose it in public runtime config.
:::

## Create the admin token {#admin-token}

In Directus, open an admin user and create a static token, then store it in an `.env` entry:

```txt [.env]
DIRECTUS_TOKEN=<paste-your-token-here>
```

![Directus Admin screenshot](../img/directus-admin-token.png)

## Queries {#queries}

[Global query parameters](https://docs.directus.io/reference/query) go straight into rstore find options:

```ts
const { data: todos } = await store.Todos.query(q => q.many({
  filter: {
    completed: { _eq: false },
  },
  fields: ['id', 'title', 'completed'],
  sort: ['-date_created'],
  limit: 20,
  offset: 0,
}))
```

Supported keys, at the top level of find options or in `params`: `filter`, `fields`, `search`, `sort`, `limit`, `offset`, `page`, `deep`, `alias`, `backlink`, `version`, `versionRaw`. rstore `pageIndex` and `pageSize` become `offset` and `limit` when no explicit Directus pagination is given. rstore function filters (`filter: item => ...`) only filter the cache and are never sent.

## Cache filtering {#cache-filtering}

Supported Directus filters, sorting and pagination are evaluated locally when reading from the rstore cache. When a query cannot be evaluated safely, rstore falls through to a Directus fetch instead of returning a possibly wrong cache result.

Local evaluation supports scalar operators (`_eq`, `_neq`, `_lt`, `_lte`, `_gt`, `_gte`, `_in`, `_nin`, `_null`, `_nnull`, string contains/starts/ends variants, `_between`, `_nbetween`, `_empty`, `_nempty`, `_regex`), `$NOW`, and function parameters such as `year(date_created)`.

These filters are sent to Directus but not evaluated locally, so the query always fetches:

- relation filters
- `$CURRENT_USER`, `$CURRENT_ROLE`, `$CURRENT_ROLES` and `$CURRENT_POLICIES`
- `$FOLLOW`
- geometry operators

## Generated schema {#generated-schema}

The generator produces rstore collections with:

- primary key aware `getKey` functions
- Directus singleton metadata
- TypeScript item interfaces from Directus fields
- safe one-to-many alias-side relations

Singleton collections expose one stable local key: reads use Directus singleton reads and updates use singleton updates. Many-to-one foreign key fields stay regular scalar fields. Alias-side relations are only generated when Directus exposes a non-colliding alias field, so raw foreign keys are never replaced by nested objects in the cache.

## Extension points {#hooks}

`createDirectusRstorePlugin({ url, client, scopeId })` builds the rstore plugin. It takes an existing Directus SDK client through `client`, or creates one (REST + authentication) from `url`. It is a `remote` category [plugin](/guide/plugin/setup) registering these [hooks](/guide/plugin/hooks): `fetchFirst`, `fetchMany`, `fetchRelations`, `cacheFilterFirst`, `cacheFilterMany`, `createItem`, `createMany`, `updateItem`, `updateMany`, `deleteItem` and `deleteMany`. Add your own plugin to adjust requests or results.

## See also {#see-also}

- [Nuxt + Directus](/plugins/nuxt-directus)
- [Vite + Directus](/plugins/vite-directus)
- [Plugin hooks](/guide/plugin/hooks)
