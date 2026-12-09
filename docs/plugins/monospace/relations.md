# Monospace Relations {#monospace-relations}

> Prerequisite: [Monospace connector](/plugins/monospace/).

Relations are generated from the workspace schema, loaded with `include`, and written through [form relation methods](/guide/data/form#relation-methods).

## Generated relations and includes {#relations}

Relations are detected from the Monospace OpenAPI document — to-one relation fields (`$ref` schemas, optionally nullable) and to-many relation fields (`{ data: [...] }` envelope schemas) that point to another exposed collection — and joined on the **real foreign key columns** resolved from the schema metadata FK constraints. For example, `Todos.author` backed by the `author_id -> Profiles.id` constraint becomes a relation with `on: { id: 'author_id' }`, and the backward `Profiles.todos` becomes `many: true, on: { author_id: 'id' }` (relations may also join through non-primary-key unique columns, matching the constraint). The generated item interfaces type relation fields with the generated interfaces (`author?: Profiles | null`, `todos?: Todos[]`), and the FK columns themselves are plain typed fields (`author_id?: string | null`).

The `include` find option maps to the Monospace [`include` query parameter](https://docs.monospace.io/en/developer/api/field-selection): included relations are embedded in the same request (for example `fields=*&include[author][fields]=*`), so no extra round trip is needed. Related items are written to the rstore cache and resolved through the wrapped item relation accessors:

```vue
<script lang="ts" setup>
const store = useStore()

const { data: todos } = await store.Todos.query(q => q.many({
  include: {
    author: true,
  },
}))

// `author` resolves the related Profiles item from the cache.
const authors = computed(() => todos.value.map(todo => todo.author?.name))
</script>
```

Nested relations can be included recursively with `include: { author: { include: { todos: true } } }` (`include[author][include][todos][fields]=*`). Each included relation selects every field, and to-many relations are requested with `limit: -1`, because Monospace otherwise embeds at most 100 related items per parent and the truncated lists would be cached.

Raw Monospace include options can be passed through `params.include`. They are merged into the generated include, your values winning — for example to narrow fields or to filter, sort, and paginate a to-many relation:

```ts
const { data: profiles } = await store.Profiles.query(q => q.many({
  include: { todos: true },
  params: {
    include: {
      todos: {
        filter: { completed: { _eq: false } },
        sort: [{ created_at: { direction: 'desc' } }],
        limit: 5,
      },
    },
  },
}))
```

Monospace accepts `filter`, `sort`, `limit`, and `offset` on to-many includes, only `filter` on nullable to-one includes, and none of them on required to-one includes. The cache resolves relation accessors through FK joins on every cached related item, so it cannot reproduce a filtered or paginated include: such queries always fetch.

## Cache mapping {#cache-mapping}

How the adapter maps Monospace responses to the rstore cache:

- To-many `{ data: [...] }` envelopes are unwrapped to plain arrays before items reach rstore, which is why generated to-many fields are typed `Todos[]`.
- Relation accessors join on the real FK columns (for example `Todos.author_id`), which the API returns like any other column. When you pass an explicit `fields` list together with `include`, the adapter automatically appends the FK columns backing the included relations so the cache join always resolves; wildcard (`*`) selections already contain them. Narrowed include `fields` likewise get the related items' join and primary key columns.
- When a query with `include` is served from the cache, the plugin issues one follow-up request to re-fetch items whose relations cannot be resolved locally. A to-one relation resolvable from the cache — a `null` FK column, or a non-null FK column whose target item is already cached — is not re-fetched. To-many relations cannot distinguish "not loaded" from "no related items", so cache-served results always re-fetch them.
- Relation fields pointing to schemas that are not exposed collections (missing from `x-monospace-mappings`) stay typed as `any` and do not become relations.

## Relational writes {#relational-writes}

Form [relation methods](/guide/data/form#relation-methods) (`$connect`, `$disconnect`, `$set`) are serialized into mutation body writes when the form is submitted:

```ts
const form = store.Todos.createForm()
form.title = 'A'
form.author.$connect({ id: 'p1' })
await form.$submit()
// POST /api/{workspace}/items/Todos?fields=*
// [{ "title": "A", "author": { "_connect": { "key": { "id": "p1" } } } }]
```

- To-one `$connect(item)` on **create** becomes a single `{ _connect: { key } }` object keyed by the constraint's referenced columns (above), because Monospace create inputs do not accept FK columns. On **update** it writes the relation's real FK columns (`{ "author_id": "p1" }`), which update inputs accept. Referenced column values missing from the connected item (for example connecting an email-joined relation by `id` only) are resolved from the rstore cache; when they cannot be resolved the mutation fails with an error naming the missing columns.
- To-one `$disconnect()` writes `null` to the FK columns on update and omits the relation on create.
- FK columns set directly on a create body (`store.Todos.create({ title: 'A', author_id: 'p1' })`, also with `createMany`) are translated into the same `_connect` operation; `null` FK columns are omitted.
- A to-one relation on the backward side of a one-to-one relation (the FK lives on the target, as declared by the generated relation meta `forward: false`) has no FK columns to write: `$connect` becomes `_connect` (a single object on create, `[{ _connect: { key } }]` on update) and `$disconnect()` becomes `[{ _disconnect: {} }]` on update.
- Generated collections carry the relation direction from the schema metadata, so a one-to-one relation whose FK columns are also the whole primary key of the mutated collection is still written as a forward relation. Hand-written collections without that meta treat a to-one relation joining on exactly the mutated collection primary key columns as backward.
- To-many `$connect(item)` becomes a `_connect: { keys: [{ ... }] }` [relational write operation](https://docs.monospace.io/en/developer/api/relational-data) — there are no columns on the parent side to write. The accepted key columns are derived from the OpenAPI `...ConnectBackwardKeysInput` schemas (any unique column subset of the target), with missing columns resolved from the rstore cache when possible.
- To-many `$disconnect(item)` becomes `_disconnect` with a primary key filter and `$disconnect()` without arguments disconnects all related items with `_disconnect: {}`. `$set(items)` is decomposed into `_connect` for newly added items and `_disconnect` for removed ones, relative to the related items currently in the rstore cache.
- To-many relation fields carry an array of operations in both create and update requests, matching the shapes accepted by the Monospace API. To-many disconnect operations are dropped on create — a new item has nothing to disconnect and Monospace create bodies only accept `_create`/`_connect`.

Monospace operation payloads assigned directly to a relation field (for example `form.author = [{ _connect: { key: { id: 'p1' } } }]`, or nested `_create`/`_update` payloads) are sent to the API untouched.

After a successful mutation the cache stays consistent without a refetch: to-one FK columns come back on the mutation response (requested with `fields=*`) like any other column, and for to-many operations the plugin patches the real FK columns on the affected target items in the cache (pointing them at the mutated parent on connect, `null` on disconnect). When a to-many connected item is known only by non-primary-key connect columns and cannot be resolved from the cache, the cache patch is skipped instead of writing a broken stub.

## Write limitations {#write-limitations}

- Hand-written collections without generated connect key metadata fall back to primary key connect keys for to-many operations, which only works for relations joining on the target primary key.
- `$set` decomposition and cache reconciliation resolve "currently related" items from the rstore cache, so related items that were never loaded are not disconnected by `$set`. Use `$disconnect()` without arguments to disconnect everything server-side.
- Form relation methods never produce inline `_create` operations; assign the payload directly to the relation field to create related items in the same request.

## See also {#see-also}

- [Monospace connector](/plugins/monospace/)
- [Form relation methods](/guide/data/form#relation-methods)
- Monospace [field selection](https://docs.monospace.io/en/developer/api/field-selection) and [relational data](https://docs.monospace.io/en/developer/api/relational-data)
