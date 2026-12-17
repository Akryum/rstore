import type { ModuleOptions } from './types'
import fs from 'node:fs'
import { createResolver, defineNuxtModule, useLogger } from '@nuxt/kit'
import { createCollectionsLoader, loadDrizzleProject } from '@rstore/drizzle/schema'
import { createJiti } from 'jiti'
import path from 'pathe'
import { registerRuntimeConfigTemplate } from './config'
import { setupOffline } from './offline'
import { setupRealtime } from './realtime'
import { createRuntimeResolver } from './resolveRuntime'
import { registerApiRoutes, registerRuntimeImports } from './routes'
import { registerDrizzleTemplates, registerRstoreNuxtImports } from './templates'

export type * from '../runtime/types'
export type { ModuleOptions } from './types'

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'rstore-nuxt-drizzle',
    configKey: 'rstoreDrizzle',
    compatibility: {
      nuxt: '^3.19.2 || >=4.1.2',
    },
  },
  moduleDependencies: {
    '@rstore/nuxt': {},
  },
  defaults: {},
  async setup(options, nuxt) {
    const log = useLogger('rstore-drizzle')
    const { resolve } = createResolver(import.meta.url)
    const resolveRuntime = createRuntimeResolver(resolve)

    nuxt.hook('prepare:types', ({ references }) => {
      references.push({ path: resolveRuntime('./runtime/types.ts') })
    })

    const drizzleConfigPath = options.drizzleConfigPath ?? 'drizzle.config.ts'
    const drizzleConfigFullPath = path.resolve(nuxt.options.rootDir, drizzleConfigPath)
    if (!fs.existsSync(drizzleConfigFullPath)) {
      log.warn(`Drizzle config not found, skipping drizzle module (looking for ${drizzleConfigPath})`)
      return
    }

    const jiti = createJiti(import.meta.url, {
      moduleCache: false,
    })
    const { drizzleConfig, drizzleSchemaPath } = await loadDrizzleProject({
      rootDir: nuxt.options.rootDir,
      drizzleConfigPath,
      jiti,
    })

    const apiPath = options.apiPath ?? '/api/rstore'
    const scopeId = options.scopeId ?? 'rstore-drizzle'
    const getCollections = createCollectionsLoader({
      jiti,
      drizzleSchemaPath,
      drizzleConfig,
      scopeId,
    })

    registerApiRoutes(resolveRuntime, apiPath)
    registerRuntimeImports(resolveRuntime)
    registerDrizzleTemplates({
      nuxt,
      drizzleSchemaPath,
      drizzleConfig,
      drizzleImport: options.drizzleImport,
      queryLimits: options.queryLimits,
      getCollections,
    })
    const { addPluginImport } = await registerRstoreNuxtImports(nuxt, resolveRuntime)
    const realtime = setupRealtime({ options, nuxt, resolve: resolveRuntime, addPluginImport })
    const offlineOptions = setupOffline({ options, nuxt, resolve: resolveRuntime, addPluginImport })
    registerRuntimeConfigTemplate({
      apiPath,
      cacheScopeFields: options.cacheScopeFields,
      realtime,
      scopeId,
      drizzleConfig,
      offlineOptions,
    })
  },
})
