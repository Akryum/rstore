// @ts-expect-error virtual module
import { scopeId, wsAutoReconnect, wsClientEndpoint, wsHeartbeatInterval } from '#build/$rstore-drizzle-config.js'
import { createDrizzleRealtimePlugin } from '@rstore/drizzle'

/** Nuxt flavor of the realtime plugin: options come from the generated runtime config. */
export default createDrizzleRealtimePlugin({
  scopeId,
  wsClientEndpoint,
  wsHeartbeatInterval,
  wsAutoReconnect,
})
