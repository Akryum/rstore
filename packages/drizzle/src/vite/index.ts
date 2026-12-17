import type { Collection } from '@rstore/shared'
import type { Plugin, ResolvedConfig } from 'vite'
import { dirname, relative } from 'node:path'
import process from 'node:process'
import { createRstoreVirtualModulePlugin } from '@rstore/connector-toolkit/vite'
import { createJiti } from 'jiti'
import path from 'pathe'
import { DEFAULT_API_PATH, DEFAULT_SCOPE_ID } from '../plugin/context'
import {
  createCollectionsLoader,
  DEFAULT_DRIZZLE_CONFIG_PATH,
  loadDrizzleProject,
  resolveDrizzleSchemaPathSync,
} from '../schema'
import {
  generateDeclarations,
  generateIndexTemplate,
  generatePluginTemplate,
  generateSchemaTemplate,
  VIRTUAL_MODULE_ID,
  VIRTUAL_PLUGIN_ID,
  VIRTUAL_SCHEMA_ID,
} from './templates'

/** Default realtime WebSocket endpoint, matching the Nuxt module. */
const DEFAULT_WS_ENDPOINT = '/api/rstore-realtime/ws'

/** Options accepted by the rstore Drizzle Vite plugin. */
export interface RstoreDrizzleViteOptions {
  /**
   * Path to the drizzle-kit config file, relative to the Vite root.
   * @default 'drizzle.config.ts'
   */
  drizzleConfigPath?: string
  /**
   * REST API base path the server handlers are mounted on.
   * @default '/api/rstore'
   */
  apiPath?: string
  /**
   * Scope id under which the generated collections and plugins register.
   * @default 'rstore-drizzle'
   */
  scopeId?: string
  /** Indexed field eligible for an authorized complete snapshot, by collection. */
  cacheScopeFields?: Record<string, string>
  /** Generate the realtime plugin (`drizzleRealtimePlugin`). */
  ws?: boolean | {
    /**
     * URL the client uses to connect to the realtime WebSocket.
     * @default '/api/rstore-realtime/ws'
     */
    clientEndpoint?: string
    /**
     * Heartbeat interval in milliseconds.
     * @default 10000
     */
    heartbeatInterval?: number
    /**
     * Auto-reconnect configuration forwarded to `useWebSocket`.
     * @default true
     */
    autoReconnect?: boolean | { retries?: number, delay?: number }
  }
  /**
   * Type declaration file path. Set to `false` to disable generation.
   * @default 'rstore-drizzle.d.ts'
   */
  dts?: string | boolean
}

/**
 * Creates the Vite plugin serving the generated rstore Drizzle modules:
 *
 * - `virtual:rstore-drizzle/schema`: collections derived from the Drizzle schema.
 * - `virtual:rstore-drizzle/plugin`: the configured client plugin(s).
 * - `virtual:rstore-drizzle`: both of the above.
 *
 * @param options Plugin options; all optional.
 */
export function rstoreDrizzle(options: RstoreDrizzleViteOptions = {}): Plugin {
  const scopeId = options.scopeId ?? DEFAULT_SCOPE_ID
  const wsOptions = typeof options.ws === 'object' ? options.ws : {}
  const realtime = options.ws
    ? {
        wsClientEndpoint: wsOptions.clientEndpoint ?? DEFAULT_WS_ENDPOINT,
        wsHeartbeatInterval: wsOptions.heartbeatInterval ?? 10000,
        wsAutoReconnect: wsOptions.autoReconnect ?? true,
      }
    : null

  /** Dialect and schema file captured by the last collections load. */
  let project: { dialect: string, schemaPath: string, root: string } | undefined

  return createRstoreVirtualModulePlugin<Collection>({
    name: 'rstore-vite-drizzle',
    virtualIds: {
      index: VIRTUAL_MODULE_ID,
      schema: VIRTUAL_SCHEMA_ID,
      plugin: VIRTUAL_PLUGIN_ID,
    },
    loadCollections: async ({ config }) => {
      const root = rootDir(config)
      const jiti = createJiti(import.meta.url, { moduleCache: false })
      const loaded = await loadDrizzleProject({
        rootDir: root,
        drizzleConfigPath: options.drizzleConfigPath,
        jiti,
      })
      project = { dialect: loaded.drizzleConfig.dialect, schemaPath: loaded.drizzleSchemaPath, root }
      return createCollectionsLoader({
        jiti,
        drizzleSchemaPath: loaded.drizzleSchemaPath,
        drizzleConfig: loaded.drizzleConfig,
        scopeId,
      })()
    },
    generateIndex: () => generateIndexTemplate(!!realtime),
    generateSchema: collections => generateSchemaTemplate(collections),
    generatePlugin: () => generatePluginTemplate({
      apiPath: options.apiPath ?? DEFAULT_API_PATH,
      scopeId,
      dialect: project!.dialect,
      cacheScopeFields: options.cacheScopeFields ?? {},
      realtime,
    }),
    generateDeclarations: collections => generateDeclarations(
      collections,
      declarationImport(project!.root, project!.schemaPath, options.dts),
      !!realtime,
    ),
    dts: options.dts,
    defaultDtsFileName: 'rstore-drizzle.d.ts',
    resolveWatchFiles: ({ config }) => {
      const root = rootDir(config)
      const schemaPath = project?.schemaPath ?? resolveDrizzleSchemaPathSync({
        rootDir: root,
        drizzleConfigPath: options.drizzleConfigPath,
      })
      return [
        path.resolve(root, options.drizzleConfigPath ?? DEFAULT_DRIZZLE_CONFIG_PATH),
        ...(schemaPath ? [schemaPath] : []),
      ]
    },
  })
}

/** Vite project root, falling back to the working directory before `configResolved`. */
function rootDir(config: ResolvedConfig | undefined): string {
  return config?.root ?? process.cwd()
}

/**
 * Module specifier of the Drizzle schema as seen from the declaration file.
 * The declaration file sits at the project root unless `dts` points elsewhere;
 * the specifier is made relative to it, without the file extension.
 */
function declarationImport(root: string, schemaPath: string, dts: string | boolean | undefined): string {
  const dtsDir = typeof dts === 'string' ? dirname(path.resolve(root, dts)) : root
  const rel = relative(dtsDir, schemaPath).replace(/\.[cm]?[jt]s$/, '')
  return rel.startsWith('.') ? rel : `./${rel}`
}
