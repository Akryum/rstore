import type { CustomCollectionMeta } from '@rstore/vue'
import type { MySqlDatabase } from 'drizzle-orm/mysql-core'
import type { PgDatabase } from 'drizzle-orm/pg-core'
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core'
import type { RstoreDrizzleQueryLimits } from './utils/limits'

/** Drizzle SQL dialects supported by the server handlers. */
export type Dialect = 'postgresql' | 'mysql' | 'singlestore' | 'sqlite' | 'gel' | 'turso'

/**
 * A Drizzle database of any supported dialect (the relational query API must
 * be enabled by passing `schema` to `drizzle()`).
 */
export type DrizzleDatabase
  = | PgDatabase<any, any, any>
    | MySqlDatabase<any, any, any, any>
    | BaseSQLiteDatabase<any, any, any, any>

/**
 * Everything the server handlers need to know about the Drizzle project.
 *
 * Hosts either pass resolved metadata directly (the Nuxt module does, from
 * its generated template) or let {@link createDrizzleServer} derive it from a
 * schema module.
 */
export interface DrizzleServerConfig {
  /** Schema module exports keyed by collection name (tables are picked out of it). */
  tables: Record<string, unknown>
  /** Collection metadata (`table`, `primaryKeys`) keyed by collection name. */
  collectionMetas: Record<string, CustomCollectionMeta>
  /** rstore relations keyed by collection name. */
  collectionRelations: Record<string, Record<string, any>>
  /** Drizzle SQL dialect. */
  dialect: Dialect
  /** Overrides for the default {@link RstoreDrizzleQueryLimits}. */
  queryLimits?: Partial<RstoreDrizzleQueryLimits>
  /**
   * Returns the Drizzle database instance. Called for every operation, so it
   * can resolve a per-request connection.
   *
   * drizzle-orm has no generic database type, so the dialect classes are
   * unioned; every dialect exposes the query surface used here.
   */
  useDrizzle: () => DrizzleDatabase
}

let serverConfig: DrizzleServerConfig | null = null

/**
 * Registers the Drizzle project the server handlers operate on. Must run
 * before the first request (and before `hooksForTable` / `allowTables`, which
 * resolve table names). Calling it again replaces the previous config.
 *
 * @param config The resolved server config.
 */
export function configureDrizzleServer(config: DrizzleServerConfig) {
  serverConfig = config
}

/**
 * Returns the registered server config.
 *
 * @throws When {@link configureDrizzleServer} (or `createDrizzleServer`) was not called yet.
 */
export function getDrizzleServerConfig(): DrizzleServerConfig {
  if (!serverConfig) {
    throw new Error('@rstore/drizzle server is not configured: call configureDrizzleServer() or createDrizzleServer() first')
  }
  return serverConfig
}
