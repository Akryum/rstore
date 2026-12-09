# Connector Toolkit {#connector-toolkit}

`@rstore/connector-toolkit` holds the building blocks shared by the REST connectors ([Directus](/plugins/directus/) and [Monospace](/plugins/monospace/)): query building, a cache-side filter engine, relation batching and code generation for the Nuxt and Vite integrations. Use it to write your own connector with the same behavior. Application code normally does not need it.

The package is pre-1.0 (`0.x`) and has two entry points: `@rstore/connector-toolkit` and `@rstore/connector-toolkit/vite`.

```sh
pnpm add @rstore/connector-toolkit
```

## Overview {#overview}

A connector is an rstore [plugin](/guide/plugin/setup) plus a generator. The toolkit covers the repeated parts:

| Area | Exports | Role |
| --- | --- | --- |
| Query | `createConnectorQuery`, `stripPrimaryKeys` | Turn rstore find options into REST query options. |
| Filter | `createFilterEngine`, `normalizeSort`, `sortItems`, `paginateItems`, `evaluateOperator` | Evaluate filter, sort and pagination on cached items. |
| Relations | `createBatchedRelationFilter` | One filter fetching the related items of many items. |
| Codegen | `generateCollectionsTemplate`, `generateItemsTemplate`, `generateTypedCollectionsTemplate`, `generateViteSchemaTemplate`, `generateViteIndexTemplate`, `generateViteDeclarations` and identifier helpers | Emit collections and types for Nuxt and Vite. |
| Vite | `createRstoreVirtualModulePlugin` | Serve generated virtual modules. |
| Utils | `toArray`, `isRecord` | Small helpers. |

## Query building {#query}

### createConnectorQuery() {#createConnectorQuery}

Creates a REST query from rstore find options.

- **Type** `(findOptions, overrides, options: { knownKeys, mergeParams?, respectPageOption? }) => TQuery`
- **Details** Copies `params`, then the known top-level find options, then maps `pageIndex` / `pageSize` to `limit` / `offset` when the query has no explicit pagination, then applies `overrides`. rstore function filters are removed since they cannot be sent. `knownKeys` lists the query keys the connector accepts. `mergeParams` assigns `params` wholesale, custom keys included. `respectPageOption` skips the page mapping when the query has a `page` option.

`stripPrimaryKeys(...)` removes primary key fields from a mutation body.

## Cache-side filtering {#filter}

### createFilterEngine() {#createFilterEngine}

Creates `{ evaluateFilter, applyQuery }` for a connector dialect. `applyQuery(items, query, context?)` applies filter, sort and pagination to cached items and returns either the result or an unsupported evaluation (`supported: false` with a `reason`) so the plugin falls back to a fetch. See [Directus cache filtering](/plugins/directus/#cache-filtering) for what a dialect looks like in practice.

`FilterEngineDialect` fields:

| Field | Type | Description |
| --- | --- | --- |
| `name` | `string` | Connector name used in unsupported reasons. Required. |
| `normalizeSort` | `(sort) => NormalizedSort` | Turns the connector sort specifier into ordered fields. Required. |
| `supportsNotGroup` | `boolean` | Supports the `_not` logical group. |
| `equalityShorthand` | `boolean` | A primitive field value means `_eq`. |
| `rejectNestedFieldKeys` | `boolean` | Non-underscore keys in a field filter are relational conditions: unsupported. |
| `unsupportedOperatorReason` | `(operator) => string \| undefined` | Marks operators that can never be evaluated locally. |
| `readItemValue` | `(item, key) => any` | Reads a field, default `item[key]`. |
| `normalizeFieldValue` | `(value, field, context) => any` | Normalizes values before comparing or sorting (for example 64-bit integers as strings). |
| `resolveFilterValue` | `(value, context) => ResolvedFilterValue` | Resolves dynamic values such as `$NOW`. |
| `extraOperators` | `ExtraOperatorEvaluator` | Connector operators tried before the core ones. Return `undefined` to fall through. |
| `unsupportedQueryChecks` | `{ test, reason }[]` | Query shapes that force a fetch. |
| `paginate` | `{ supportsPage?, unlimitedSentinels? }` | `supportsPage` honors a 1-based `page`. `unlimitedSentinels` treats `limit <= 0` as unlimited. |

`FilterContext` carries the `collection` (to detect relation filters) and an injectable `now`. Lower-level helpers: `evaluateOperator`, `normalizeSort`, `normalizeSortStrings` (`-field` is descending), `sortItems` (nulls last ascending), `paginateItems`, `supported()` and `unsupported(reason)`.

## Relations {#relations}

### createBatchedRelationFilter() {#createBatchedRelationFilter}

Builds one filter matching the related items of many items. `on` maps target fields to source fields. A single-entry map gives a deduplicated `_in` filter. A composite map gives an `_or` of `_and` equality groups. Items with missing values are skipped, and `undefined` is returned when nothing is usable. Use `readValue` to customize how source values are read.

## Code generation {#codegen}

The templates consume `CodegenCollection` objects (`name`, `scopeId`, `meta`, `relations`, `getKeyExpression`, `typeName`) and return source strings. `generateCollectionsTemplate` feeds `@rstore/nuxt`'s `addCollectionImport`. `generateItemsTemplate` and `generateTypedCollectionsTemplate` produce the types. For Vite, `generateViteSchemaTemplate`, `generateViteIndexTemplate` and `generateViteDeclarations` take `VirtualModuleNames` (`virtualId`, `clientBinding`, `pluginBinding`, `packageName`, `clientTypeName`, `pluginFactoryName`). `createGetKeyExpression`, `collectionTypeName`, `tsPropertyName`, `itemAccessExpression` and `indent` help writing them.

## Vite plugin factory {#vite}

`createRstoreVirtualModulePlugin(options)` from `@rstore/connector-toolkit/vite` owns virtual module id resolution, memoized collection loading, declaration file output and local file watching. A connector only supplies callbacks:

| Option | Description |
| --- | --- |
| `name` | Vite plugin name. |
| `virtualIds` | `{ index, schema, plugin }` public module ids. |
| `loadCollections` | Loads the generated collections once per plugin instance. |
| `generateIndex` / `generateSchema` / `generatePlugin` | Source of each virtual module. |
| `generateDeclarations` | Content of the `.d.ts` file. |
| `dts` | Declaration path, or `false` to disable. |
| `defaultDtsFileName` | File name used when `dts` is omitted or `true`. |
| `resolveWatchFiles` | Local files whose changes invalidate the collections. |

## See also {#see-also}

- [Directus connector](/plugins/directus/)
- [Monospace connector](/plugins/monospace/)
- [Plugin setup](/guide/plugin/setup)
