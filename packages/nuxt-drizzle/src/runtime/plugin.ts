// @ts-expect-error virtual module
import * as config from '#build/$rstore-drizzle-config.js'
import { useRequestFetch } from '#imports'
import { createDrizzlePlugin } from '@rstore/drizzle'

/** Nuxt flavor of the Drizzle plugin: options come from the generated runtime config. */
export default createDrizzlePlugin({
  apiPath: config.apiPath,
  dialect: config.dialect,
  scopeId: config.scopeId,
  cacheScopeFields: config.cacheScopeFields,
  // Bound per request so SSR forwards the incoming headers/cookies.
  requestFetch: () => useRequestFetch() as any,
})
