// @ts-expect-error virtual file
import { collectionMetas, collectionRelations, dialect, queryLimits, tables, useDrizzles } from '$rstore-drizzle-server-utils.js'
import { configureDrizzleServer } from '@rstore/drizzle/server'

/**
 * Hands the build-time project description (generated Nitro template) to the
 * framework-agnostic server.
 *
 * Every Nuxt server entry calls this at module level, so the config is
 * registered before any handler or user hook resolves a table. It must be a
 * call: Nitro assumes bare side-effect imports are removable and drops them.
 */
export function configureNuxtDrizzleServer() {
  configureDrizzleServer({
    tables,
    collectionMetas,
    collectionRelations,
    dialect,
    queryLimits,
    useDrizzle: () => useDrizzles.default(),
  })
}
