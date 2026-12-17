import type { VueStore } from '@rstore/vue'
import { definePlugin } from '@rstore/vue'
import { DEFAULT_SCOPE_ID } from './plugin/context'
import { gte } from './utils/where'

/** Options accepted by {@link createDrizzleOfflinePlugin}. */
export interface DrizzleOfflinePluginOptions {
  /**
   * Scope id the sync hook applies to. Must match the REST plugin.
   * @default 'rstore-drizzle'
   */
  scopeId?: string
  /** Serializes the `lastUpdatedAt` date used in the delta sync `where`. */
  serializeDateValue?: (date: Date) => any
}

/**
 * Creates the plugin implementing the `syncCollection` hook for
 * `@rstore/offline`: it deletes server-removed rows and fetches rows updated
 * since the last sync.
 *
 * @param options Offline sync options.
 */
export function createDrizzleOfflinePlugin(options: DrizzleOfflinePluginOptions = {}) {
  return definePlugin({
    name: 'rstore-drizzle-offline',

    category: 'local',

    scopeId: options.scopeId ?? DEFAULT_SCOPE_ID,

    setup({ hook }) {
      if (typeof window !== 'undefined') {
        hook('syncCollection', async ({ store, collection, lastUpdatedAt, loadedItems, storeItems, deleteItems }) => {
          const collectionApi = (store as VueStore).$collection(collection.name)
          if (!collectionApi) {
            throw new Error(`Collection ${collection.name} not found in store`)
          }

          let date: any = lastUpdatedAt ?? new Date(0)
          if (options.serializeDateValue) {
            date = options.serializeDateValue(date)
          }

          // Check for deleted items
          const loadedKeys = loadedItems().map(item => collection.getKey(item)!)
          const existingItems = await collectionApi.findMany({
            params: {
              keys: loadedKeys,
              columns: (collection.meta?.primaryKeys ?? ['id']).reduce((acc, key) => {
                acc[key] = true
                return acc
              }, {} as Record<string, true>),
            },
            fetchPolicy: 'no-cache',
          })
          const existingKeys = new Set(existingItems.map(item => collection.getKey(item)!))
          const itemsToDeleteKeys = loadedKeys.filter(key => !existingKeys.has(key))
          deleteItems(itemsToDeleteKeys)

          const items = await collectionApi.findMany({
            where: gte('updatedAt', date),
            fetchPolicy: 'no-cache',
          })

          storeItems(items.map(item => item.$raw()))
        })
      }
    },
  })
}
