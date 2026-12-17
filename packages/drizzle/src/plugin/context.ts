import type { $Fetch } from 'ofetch'
import { ofetch } from 'ofetch'
import { getRstoreDrizzleClientId, RSTORE_DRIZZLE_CLIENT_ID_HEADER } from '../utils/client-id'

/** Default REST API base path, matching the server router and the Nuxt module. */
export const DEFAULT_API_PATH = '/api/rstore'

/** Default rstore plugin scope id shared by the Drizzle plugins. */
export const DEFAULT_SCOPE_ID = 'rstore-drizzle'

/** Options shared by the client plugin factories. */
export interface DrizzlePluginOptions {
  /**
   * REST API base path the server handlers are mounted on.
   * @default '/api/rstore'
   */
  apiPath?: string
  /** Drizzle SQL dialect, used to mirror server filtering locally (e.g. `sqlite`). */
  dialect: string
  /**
   * Scope id under which the plugin registers.
   * @default 'rstore-drizzle'
   */
  scopeId?: string
  /** Indexed field eligible for an authorized complete snapshot, by collection. */
  cacheScopeFields?: Record<string, string>
  /**
   * Returns the fetch implementation used for API requests. Called once when
   * the plugin is set up on a store, so hosts can bind a per-request fetch
   * (Nuxt passes `useRequestFetch`). Defaults to `ofetch`.
   */
  requestFetch?: () => $Fetch
}

/** Runtime context shared by client hook installers. */
export interface DrizzlePluginContext {
  /** Configured REST API base path. */
  apiPath: string
  /** Drizzle SQL dialect used by where filtering. */
  dialect: string
  /** Configured equality partitions verified by server hooks. */
  cacheScopeFields?: Record<string, string>
  /** Fetch implementation used for API requests. */
  requestFetch: $Fetch
}

/** Create the shared runtime context for the plugin setup. */
export function createDrizzlePluginContext(options: DrizzlePluginOptions): DrizzlePluginContext {
  return {
    apiPath: options.apiPath ?? DEFAULT_API_PATH,
    dialect: options.dialect,
    cacheScopeFields: options.cacheScopeFields,
    requestFetch: options.requestFetch?.() ?? ofetch,
  }
}

/** Return headers carrying the current realtime client id when present. */
export function clientIdHeaders(): Record<string, string> | undefined {
  const id = getRstoreDrizzleClientId()
  return id ? { [RSTORE_DRIZZLE_CLIENT_ID_HEADER]: id } : undefined
}
