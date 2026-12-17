/**
 * Client entry of `@rstore/drizzle`: the rstore plugins talking to the REST
 * API served by `@rstore/drizzle/server`, and the where-clause helpers.
 */

export { createDrizzlePlugin } from './plugin'
export { createDrizzleOfflinePlugin } from './plugin-offline'
export type { DrizzleOfflinePluginOptions } from './plugin-offline'
export { createDrizzleRealtimePlugin } from './plugin-realtime'
export type { DrizzleRealtimePluginOptions } from './plugin-realtime-options'
export { DEFAULT_API_PATH, DEFAULT_SCOPE_ID } from './plugin/context'
export type { DrizzlePluginOptions } from './plugin/context'
export type * from './types'
export { getRstoreDrizzleClientId, RSTORE_DRIZZLE_CLIENT_ID_HEADER } from './utils/client-id'
export type * from './utils/types'
export * from './utils/where'
export { filterWhere } from './where'
