import type { DrizzlePluginOptions } from './context'
import { definePlugin } from '@rstore/vue'
import { installBatchHook } from './batchHook'
import { installCacheHooks } from './cacheHooks'
import { createDrizzlePluginContext, DEFAULT_SCOPE_ID } from './context'
import { installFetchHooks } from './fetchHooks'
import { installMutationHooks } from './mutationHooks'
import { installQueryCacheHooks } from './queryCacheHooks'
import { installCollectionDefaults } from './utils/defaults'

/**
 * Creates the rstore plugin that talks to the Drizzle REST API served by
 * `@rstore/drizzle/server`.
 *
 * @param options Plugin options; `dialect` is required.
 */
export function createDrizzlePlugin(options: DrizzlePluginOptions) {
  return definePlugin({
    name: 'rstore-drizzle',
    category: 'remote',
    scopeId: options.scopeId ?? DEFAULT_SCOPE_ID,
    setup({ addCollectionDefaults, hook }) {
      const ctx = createDrizzlePluginContext(options)
      installCollectionDefaults(addCollectionDefaults)
      installQueryCacheHooks(ctx, hook)
      installFetchHooks(ctx, hook)
      installCacheHooks(ctx, hook)
      installMutationHooks(ctx, hook)
      installBatchHook(ctx, hook)
    },
  })
}
