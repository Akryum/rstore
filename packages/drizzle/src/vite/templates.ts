import type { Collection } from '@rstore/shared'
import { createCollectionsTemplate } from '../schema'

/** Public virtual module ids served by the Vite plugin. */
export const VIRTUAL_MODULE_ID = 'virtual:rstore-drizzle'
export const VIRTUAL_SCHEMA_ID = 'virtual:rstore-drizzle/schema'
export const VIRTUAL_PLUGIN_ID = 'virtual:rstore-drizzle/plugin'

/** Resolved options baked into the generated plugin module. */
export interface PluginTemplateOptions {
  /** REST API base path. */
  apiPath: string
  /** Scope id of the plugins. */
  scopeId: string
  /** Drizzle SQL dialect. */
  dialect: string
  /** Equality partitions verified by server hooks. */
  cacheScopeFields: Record<string, string>
  /** Realtime options, `null` when realtime is disabled. */
  realtime: {
    wsClientEndpoint: string
    wsHeartbeatInterval: number
    wsAutoReconnect: boolean | { retries?: number, delay?: number }
  } | null
}

/**
 * Generates the `virtual:rstore-drizzle/schema` module: the collection
 * objects plus the `schema` array to hand to `createStore`.
 *
 * @param collections Collections derived from the Drizzle schema.
 */
export function generateSchemaTemplate(collections: Collection[]): string {
  const exports = createCollectionsTemplate(collections)
  return `${exports ? `${exports}\n\n` : ''}export const schema = [
  ${collections.map((_, index) => `collection${index}`).join(',\n  ')}
]

export default schema
`
}

/**
 * Generates the `virtual:rstore-drizzle/plugin` module instantiating the
 * client plugins with the plugin options.
 *
 * @param options Resolved plugin options.
 */
export function generatePluginTemplate(options: PluginTemplateOptions): string {
  const { realtime } = options
  return `import { createDrizzlePlugin${realtime ? ', createDrizzleRealtimePlugin' : ''} } from '@rstore/drizzle'

export const drizzlePlugin = createDrizzlePlugin({
  apiPath: ${JSON.stringify(options.apiPath)},
  scopeId: ${JSON.stringify(options.scopeId)},
  dialect: ${JSON.stringify(options.dialect)},
  cacheScopeFields: ${JSON.stringify(options.cacheScopeFields)},
})
${realtime
  ? `
export const drizzleRealtimePlugin = createDrizzleRealtimePlugin({
  scopeId: ${JSON.stringify(options.scopeId)},
  wsClientEndpoint: ${JSON.stringify(realtime.wsClientEndpoint)},
  wsHeartbeatInterval: ${JSON.stringify(realtime.wsHeartbeatInterval)},
  wsAutoReconnect: ${JSON.stringify(realtime.wsAutoReconnect)},
})
`
  : ''}
export default drizzlePlugin
`
}

/**
 * Generates the base `virtual:rstore-drizzle` module re-exporting the schema
 * and the plugins.
 *
 * @param realtime Whether the realtime plugin is exported.
 */
export function generateIndexTemplate(realtime: boolean): string {
  return `export { schema } from '${VIRTUAL_SCHEMA_ID}'
export { drizzlePlugin${realtime ? ', drizzleRealtimePlugin' : ''} } from '${VIRTUAL_PLUGIN_ID}'
`
}

/**
 * Generates the `.d.ts` declaring the virtual modules, typing every
 * collection item with the row type inferred from its Drizzle table.
 *
 * @param collections Collections derived from the Drizzle schema.
 * @param drizzleSchemaImport Module specifier of the Drizzle schema, resolvable from the declaration file.
 * @param realtime Whether the realtime plugin is exported.
 */
export function generateDeclarations(collections: Collection[], drizzleSchemaImport: string, realtime: boolean): string {
  const realtimeLine = realtime
    ? `\n  export const drizzleRealtimePlugin: ReturnType<typeof createDrizzleRealtimePlugin>`
    : ''
  const realtimeImport = realtime ? ', createDrizzleRealtimePlugin' : ''
  return `declare module '${VIRTUAL_SCHEMA_ID}' {
  import type { Collection, StoreSchema } from '@rstore/vue'
  import type * as drizzleSchema from ${JSON.stringify(drizzleSchemaImport)}

${collections.map((collection, index) => {
  const item = `typeof drizzleSchema.${collection.name}.$inferSelect`
  return `  export const collection${index}: Collection<${item}> & {
    readonly '~type': undefined
    readonly '~item': ${item}
    readonly name: ${JSON.stringify(collection.name)}
  }`
}).join('\n')}
  export const schema: ${collections.length ? `[${collections.map((_, index) => `typeof collection${index}`).join(', ')}]` : 'StoreSchema'}
  export default schema
}

declare module '${VIRTUAL_PLUGIN_ID}' {
  import type { createDrizzlePlugin${realtimeImport} } from '@rstore/drizzle'

  export const drizzlePlugin: ReturnType<typeof createDrizzlePlugin>${realtimeLine}
  export default drizzlePlugin
}

declare module '${VIRTUAL_MODULE_ID}' {
  import type { createDrizzlePlugin${realtimeImport} } from '@rstore/drizzle'

  export const schema: typeof import('${VIRTUAL_SCHEMA_ID}').schema
  export const drizzlePlugin: ReturnType<typeof createDrizzlePlugin>${realtimeLine}
}
`
}
