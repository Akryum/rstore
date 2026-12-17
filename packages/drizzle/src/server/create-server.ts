import type { Dialect, DrizzleServerConfig } from './config'
import { createCollectionsFromSchema } from '../schema'
import { configureDrizzleServer } from './config'

/** Options accepted by {@link createDrizzleServer}. */
export interface CreateDrizzleServerOptions extends Pick<DrizzleServerConfig, 'useDrizzle' | 'queryLimits'> {
  /** The schema module exports (`import * as schema from './schema'`): tables and relations. */
  schema: Record<string, unknown>
  /** Drizzle SQL dialect. */
  dialect: Dialect
}

/**
 * Derives the collection metadata from a Drizzle schema module and registers
 * it with {@link configureDrizzleServer}. Collection names are the schema
 * export names, exactly like the generated client collections.
 *
 * Await it before serving the first request.
 *
 * @param options Schema, dialect and database accessor.
 */
export async function createDrizzleServer(options: CreateDrizzleServerOptions): Promise<void> {
  const collections = await createCollectionsFromSchema({
    schema: options.schema,
    dialect: options.dialect,
    scopeId: 'rstore-drizzle',
  })

  const collectionMetas: DrizzleServerConfig['collectionMetas'] = {}
  const collectionRelations: DrizzleServerConfig['collectionRelations'] = {}
  for (const collection of collections) {
    collectionMetas[collection.name] = collection.meta ?? {}
    collectionRelations[collection.name] = collection.relations ?? {}
  }

  configureDrizzleServer({
    tables: options.schema,
    collectionMetas,
    collectionRelations,
    dialect: options.dialect,
    queryLimits: options.queryLimits,
    useDrizzle: options.useDrizzle,
  })
}
