/**
 * Build-time Drizzle schema codegen: derives rstore collections from a
 * Drizzle schema and renders the modules that expose them. Shared by
 * `@rstore/drizzle/vite` and `@rstore/nuxt-drizzle`; not meant for runtime code.
 */

export { DEFAULT_DRIZZLE_CONFIG_PATH, loadDrizzleProject, resolveDrizzleSchemaPathSync } from './project'
export type { DrizzleProject } from './project'
export { applyDrizzleRelations } from './relations'
export { createCollectionsFromSchema, createCollectionsLoader, getColumnKey } from './schema'
export { createCollectionsTemplate, createCollectionsTypeTemplate } from './templates'
export type { AllTableConfig, Column, DrizzleConfigLike } from './types'
