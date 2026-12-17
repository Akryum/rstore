import type { Nuxt } from '@nuxt/schema'
import type { DrizzleConfigLike } from '@rstore/drizzle/schema'
import type { Collection, CustomCollectionMeta } from '@rstore/shared'
import type { ModuleOptions } from './types'
import { addServerTemplate, addTemplate, addTypeTemplate, updateTemplates } from '@nuxt/kit'
import { createCollectionsTemplate, createCollectionsTypeTemplate } from '@rstore/drizzle/schema'

/** Register templates generated from Drizzle collections. */
export function registerDrizzleTemplates({
  nuxt,
  drizzleSchemaPath,
  drizzleConfig,
  drizzleImport,
  queryLimits,
  getCollections,
}: {
  nuxt: Nuxt
  drizzleSchemaPath: string
  drizzleConfig: DrizzleConfigLike
  drizzleImport: ModuleOptions['drizzleImport']
  queryLimits: ModuleOptions['queryLimits']
  getCollections: () => Promise<Collection[]>
}) {
  addServerTemplate({
    filename: '$rstore-drizzle-server-utils.js',
    getContents: async () => createServerUtilsTemplate({
      drizzleSchemaPath,
      drizzleConfig,
      drizzleImport,
      queryLimits,
      collections: await getCollections(),
    }),
  })

  addTemplate({
    filename: '$rstore-drizzle-collections.js',
    getContents: async () => createCollectionsTemplate(await getCollections()),
  })

  addTypeTemplate({
    filename: '$rstore-drizzle-collections.d.ts',
    getContents: async () => createCollectionsTypeTemplate(drizzleSchemaPath, await getCollections()),
  })

  if (nuxt.options.dev) {
    nuxt.hook('nitro:init', (nitro) => {
      nitro.hooks.hook('dev:reload', () => {
        updateTemplates({
          filter: template => template.filename === '$rstore-drizzle-collections.js' || template.filename === '$rstore-drizzle-collections.d.ts',
        })
      })
    })
  }
}

/** Register generated collection and runtime plugin imports with @rstore/nuxt. */
export async function registerRstoreNuxtImports(nuxt: Nuxt, resolve: (path: string) => string) {
  const { addCollectionImport, addPluginImport } = await import('@rstore/nuxt/api')
  addCollectionImport(nuxt, '#build/$rstore-drizzle-collections.js')
  addPluginImport(nuxt, resolve('./runtime/plugin'))
  return { addPluginImport }
}

function createServerUtilsTemplate({
  drizzleSchemaPath,
  drizzleConfig,
  drizzleImport,
  queryLimits,
  collections,
}: {
  drizzleSchemaPath: string
  drizzleConfig: DrizzleConfigLike
  drizzleImport: ModuleOptions['drizzleImport']
  queryLimits: ModuleOptions['queryLimits']
  collections: Collection[]
}) {
  const collectionMetas: Record<string, CustomCollectionMeta | undefined> = {}
  const collectionRelations: Record<string, any> = {}
  for (const collection of collections) {
    collectionMetas[collection.name] = collection.meta
    collectionRelations[collection.name] = collection.relations ?? {}
  }

  return `import * as schema from '${drizzleSchemaPath}'
import { ${drizzleImport?.name ?? 'useDrizzle'} as _drizzleDefault } from '${drizzleImport?.from ?? '~~/server/utils/drizzle'}'

export const tables = schema
export const collectionMetas = ${JSON.stringify(collectionMetas, null, 2)}
export const collectionRelations = ${JSON.stringify(collectionRelations, null, 2)}
export const dialect = '${drizzleConfig.dialect}'
export const queryLimits = ${JSON.stringify(queryLimits ?? {})}
export const useDrizzles = {
  default: _drizzleDefault,
}`
}
