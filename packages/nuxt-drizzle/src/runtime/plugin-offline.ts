// @ts-expect-error virtual file
import { scopeId, syncSerializeDateValue } from '#build/$rstore-drizzle-config'
import { createDrizzleOfflinePlugin } from '@rstore/drizzle'

/** Nuxt flavor of the offline sync plugin: options come from the generated runtime config. */
export default createDrizzleOfflinePlugin({
  scopeId,
  serializeDateValue: syncSerializeDateValue,
})
