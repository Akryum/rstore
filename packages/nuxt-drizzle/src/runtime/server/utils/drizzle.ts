/**
 * Server auto-import source. Registering the server config here guarantees it
 * exists before user code calls `hooksForTable` or `allowTables` at Nitro
 * plugin startup.
 */
import { configureNuxtDrizzleServer } from './configure'

configureNuxtDrizzleServer()

export {
  allowTables,
  hooksForTable,
  publishRstoreDrizzleRealtimeUpdate,
  rstoreDrizzleHooks,
  setPubSub,
} from '@rstore/drizzle/server'
export type {
  PublishRstoreDrizzleRealtimeUpdateOptions,
  RstoreDrizzlePubSub,
  RstoreDrizzlePubSubChannels,
  RstoreDrizzleRealtimeUpdateType,
} from '@rstore/drizzle/server'
