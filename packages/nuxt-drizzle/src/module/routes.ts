import { addImports, addServerHandler, addServerImports } from '@nuxt/kit'

/** Register generated REST API handlers. */
export function registerApiRoutes(resolve: (path: string) => string, apiPath: string) {
  addServerHandler({
    handler: resolve('./runtime/server/api/_batch.post'),
    route: `${apiPath}/_batch`,
    method: 'post',
  })
  for (const method of ['get', 'post'] as const) {
    addServerHandler({
      handler: resolve(`./runtime/server/api/index.${method}`),
      route: `${apiPath}/:collection`,
      method,
    })
  }
  for (const method of ['get', 'patch', 'delete'] as const) {
    addServerHandler({
      handler: resolve(`./runtime/server/api/[key]/index.${method}`),
      route: `${apiPath}/:collection/:key`,
      method,
    })
  }
}

/** Names the app can use without importing: `where` builders and client helpers. */
const CLIENT_IMPORTS = [
  'and',
  'arrayContained',
  'arrayContains',
  'arrayOverlaps',
  'between',
  'eq',
  'filterWhere',
  'getRstoreDrizzleClientId',
  'gt',
  'gte',
  'ilike',
  'inArray',
  'isNotNull',
  'isNull',
  'like',
  'lt',
  'lte',
  'ne',
  'not',
  'notBetween',
  'notIlike',
  'notInArray',
  'notLike',
  'or',
  'RSTORE_DRIZZLE_CLIENT_ID_HEADER',
]

/** Register runtime imports used by the generated API handlers. */
export function registerRuntimeImports(resolve: (path: string) => string) {
  addImports(CLIENT_IMPORTS.map(name => ({ name, from: resolve('./runtime/utils') })))
  addServerImports([
    'rstoreDrizzleHooks',
    'hooksForTable',
    'allowTables',
  ].map(name => ({ from: resolve('./runtime/server/utils/drizzle'), name })))
}
