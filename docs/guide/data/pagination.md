# Pagination <Badge text="New in v0.8.2" />

## Fetch more

You can use the `fetchMore` function returned by the query composable to fetch additional pages of data. This is useful for implementing infinite scrolling or "Load more" buttons.

By default, rstore exposes the `pageIndex` and `pageSize` options for pagination, that can be used in the [Collection hooks](../schema/collection.md#collection-hooks) or in the [Plugin hooks](../plugin/hooks.md#fetchmany) to send the pagination parameters to the backend accordingly:

- `pageIndex`: The index of the page to fetch (starting from 0). This is used to put the page at the correct position in the `pages` array ref (see [Distinct Pages](#distinct-pages)).
- `pageSize`: The number of items per page.

```ts
const { data: messages, fetchMore }
  = await store.messages.query(q => q.many({
    pageIndex: 0,
    pageSize: 10,
  }))

// ...

const { page } = await fetchMore({
  pageIndex: 1,
})
```

In case you don't really need to keep track of the pages, you don't have to use the `pageIndex` nor the `pageSize` options.

```ts
const { data: messages, fetchMore }
  = await store.messages.query(q => q.many({
    // Some options here...
  }))

// ...

await fetchMore({
  // Some other options here...
})
```

::: tip
The `fetchMore` method returns an "hybrid promise", meaning you can use the result both with `await` and directly as an object.
:::

## Distinct Pages

Live subscriptions compare resolved options after defaults and `resolveFindOptions` hooks. Equivalent resolved reads retain their subscriptions, including when `fetchPolicy`, `dedupe`, `experimentalGarbageCollection`, or `fetchOptions.autoRefresh` changes. `resultMode` remains part of subscription identity; metadata used by resolution hooks can change that identity. Teardown receives the original opening options and key.

For live pagination, use `liveQuery(builder, { pages: () => [currentPageIndex.value] })` to follow only the displayed existing page, or `{ pages: 'all' }` to follow every existing page. The default follows only the main page. Each subscription's `refresh` and `setResult` target its page. See [following selected pages](./live.md#follow-selected-pages).

Offset pages update independently: inserts and deletes can shift rows across windows and create gaps or duplicates when several pages are displayed together. Keeping several displayed pages consistent with each other, for example with pinned cursor windows, is not supported yet.

In case you want to implement pagination in the listing view as well, you can use the `pages` ref returned by the query composable. It allows to display only one page at a time.

When `fetchMore` is called, the fetched page is stored in the `pages` ref at the index corresponding to the `pageIndex` used in the fetch (or at the end of `pages` if not provided). This way, you can keep track of all the fetched pages and display them accordingly.

First you need to pass the `pageIndex` and `pageSize` options to the initial query:

```ts
const pageSize = 10
const pageIndex = ref(0)

const { fetchMore, getPage }
  = await store.messages.query(q => q.many({
    pageIndex: 0,
    pageSize,
  }))
```

::: warning
Don't use the reactive `pageIndex` ref directly in the query options. The query should always be initialized with a static `pageIndex` (usually `0`) to fetch the first page. The `pageIndex` ref should only be used to get the current page with `getPage` and to pass the correct `pageIndex` to the `fetchMore` function.
:::

Then you can create a computed property to get the current page based on the `pageIndex` ref. `getPage` returns the existing page or creates an empty page object so the UI can read `data`, `loading`, `completed`, and `error` immediately. It doesn't fetch data by itself, so call `fetchMore` for non-main pages that have not completed loading yet. The main page at index `0` is loaded by the query itself.

```ts
const currentPage = computed(() => getPage({
  pageIndex: pageIndex.value,
}))

watch(currentPage, (page) => {
  if (pageIndex.value > 0 && !page.completed && !page.loading) {
    fetchMore({
      pageIndex: pageIndex.value,
    })
  }
}, {
  immediate: true,
})
```

You can then access some useful properties of the `currentPage`:

- `page.data`: the items for the page.
- `page.loading`: whether the page has nothing to display and something is being fetched for it.
- `page.completed`: whether the latest blocking page fetch has completed.
- `page.error`: the error if the page could not be fetched.
- `page.foreground` / `page.background`: the same [fetch state objects](#foreground-and-background-fetch-state) as the query, scoped to this page <Badge text="New in v0.9" />.

::: tip
`fetchMore` is a blocking fetch, so the query-level `loading` turns `true` while an additional page loads. Use `mainPage.loading` or the page-scoped state above if you don't want to dim the already displayed items.
:::

::: info
`refresh()` reloads those pages too, so a page keeps reporting its `error` until its own re-attempt settles <Badge text="Changed in v0.9" type="warning" />. Pass `pages` to narrow it down — `refresh({ pages: [0, pageIndex] })` reloads the first page and the displayed one, and a page left out keeps both its data and its fetch state, since nothing is reset for a page that is not loaded again.

Changing the query options is a different query instead: the pages of the previous one are dropped, and the main page is loaded again from scratch. Function-valued options, such as `filter`, are local cache callbacks and do not identify the query or its pages <Badge text="Changed in v0.9" type="warning" />: when only a function changes, for example an inline callback rebuilt on re-render, the pages are kept and reloaded in place.
:::

```vue
<template>
  <UTable
    :data="currentPage.data"
    :loading="currentPage.loading"
  />
  <UAlert v-if="currentPage.error">
    <template #title>
      Error loading page: {{ currentPage.error.message }}
    </template>
  </UAlert>
</template>
```

## Page data caching and reactivity

All the first consecutive pages data will be reactively computed from the cache, while other "scarce" pages will hold in memory a list of item keys instead - meaning that the list will not be reactive to added items (but it will still react to updates and deletes).

A page fetched with `fetchPolicy: 'no-cache'` keeps its response in memory and breaks that consecutive cached sequence. Later cached pages retain item references, and the full query result includes the uncached page. Refresh respects each page's resolved fetch policy; switching a page to `no-cache` releases its previous cache ownership. Fetched and pushed `no-cache` rows still expose the wrapped item API, computed fields and cache-backed relations.

With garbage collection enabled, cache writes that move root rows out of a filter or page slice do not release ownership held by the last fetched or pushed result. A replacement result or query disposal releases ownership; other live queries can keep shared rows. Accepted pushed cache writes also count as relevant writes for other queries' confirmed absence: a keyed `computed` miss can show that key again, and an unkeyed miss can show current matching cache data. Page versions order each page independently; they do not prevent another page's accepted item write from releasing absence.

For example, if you fetch the pages 0 and 1, their respective `data` properties will be computed from the cache using `pageIndex` and `pageSize`. If you then fetch the page 3, its `data` property will also be computed from the cache, but the items will only be looked up by their keys stored in the page result and not dynamically from `pageIndex` and `pageSize`.

If you need the full query result to preserve the exact order returned by the backend, use `resultMode: 'responseRefs'`. In that mode, rstore keeps the fetched list as refs and maps those refs back to cached items, so updates and deletes still stay reactive without recomputing the list from cache order.

::: tip
If you are using cursor-based pagination instead of index-based, you still need to pass the `pageIndex` and `pageSize` options so the pages are correctly stored in the `pages` ref and the `page.data` properties are correctly computed from the cache. In addition, you can pass your own custom parameters such as the cursor to the query options (see [Customizing Find Options Types]./query.md#customizing-find-options-types).
:::

## Pagination Example

Here is the full example with navigation buttons:

```vue
<script setup lang="ts">
const store = useStore()

const pageSize = 10
const pageIndex = ref(0)

const { fetchMore, getPage }
  = await store.messages.query(q => q.many({
    pageIndex: 0,
    pageSize,
  }))

const currentPage = computed(() => getPage({
  pageIndex: pageIndex.value,
}))

watch(currentPage, (page) => {
  if (pageIndex.value > 0 && !page.completed && !page.loading) {
    fetchMore({
      pageIndex: pageIndex.value,
    })
  }
}, {
  immediate: true,
})
</script>

<template>
  <UTable
    :data="currentPage.data"
    :loading="currentPage.loading"
  />
  <UAlert v-if="currentPage.error">
    <template #title>
      Error loading page: {{ currentPage.error.message }}
    </template>
  </UAlert>
  <UButton
    :disabled="pageIndex === 0"
    @click="pageIndex--"
  >
    Previous Page
  </UButton>
  <UButton
    :disabled="currentPage.loading || currentPage.data.length < pageSize"
    @click="pageIndex++"
  >
    Next Page
  </UButton>
</template>
```

## See also

- [Query composables](./query.md#query-composables)
- [Live queries: following selected pages](./live.md#follow-selected-pages)
- [Exact page cache reads](./exact-cache.md#exact-page-cache-reads)
- [Fetch policy](./query.md#fetch-policy)
