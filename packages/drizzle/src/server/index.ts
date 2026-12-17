/**
 * Framework-agnostic Drizzle REST + realtime server for rstore.
 *
 * Configure it once with {@link createDrizzleServer} (or the lower level
 * `configureDrizzleServer`), then mount the handlers on any h3-compatible host.
 */

export { configureDrizzleServer, getDrizzleServerConfig } from './config'
export type { Dialect, DrizzleDatabase, DrizzleServerConfig } from './config'
export { createDrizzleServer } from './create-server'
export type { CreateDrizzleServerOptions } from './create-server'
export { batchHandler } from './handlers/batch'
export { createHandler } from './handlers/create'
export { deleteHandler } from './handlers/delete'
export { findManyHandler } from './handlers/find-many'
export { findOneHandler } from './handlers/find-one'
export { updateHandler } from './handlers/update'
export { closeAllRstoreDrizzlePeers, rstoreDrizzleWebSocketHooks } from './realtime/handler'
export { installRstoreDrizzleRealtimePublishing } from './realtime/publish'
export { createRstoreDrizzleRouter } from './router'
export { allowTables, hooksForTable, rstoreDrizzleHooks } from './utils/hooks'
export type * from './utils/hooks'
export type { RstoreDrizzleQueryParams, RstoreDrizzleQueryParamsOne } from './utils/index'
export { DEFAULT_QUERY_LIMITS } from './utils/limits'
export type { RstoreDrizzleQueryLimits } from './utils/limits'
export { drizzleCreate, drizzleDelete, drizzleFindMany, drizzleFindOne, drizzleUpdate } from './utils/operations'
export type { BaseOpArgs } from './utils/operations'
export { createMemoryPubSub, getPubSub, setPubSub, usePeerPubSub } from './utils/pubsub'
export type { PubSub, RstoreDrizzlePubSub, RstoreDrizzlePubSubChannels } from './utils/pubsub'
export { publishRstoreDrizzleRealtimeUpdate } from './utils/realtime'
export type {
  PublishRstoreDrizzleRealtimeChangedUpdateOptions,
  PublishRstoreDrizzleRealtimeCreatedUpdateOptions,
  PublishRstoreDrizzleRealtimeUpdateOptions,
  RstoreDrizzleRealtimeUpdateType,
} from './utils/realtime'
