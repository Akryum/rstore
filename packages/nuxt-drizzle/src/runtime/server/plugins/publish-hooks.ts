import { closeAllRstoreDrizzlePeers, installRstoreDrizzleRealtimePublishing } from '@rstore/drizzle/server'
import { defineNitroPlugin } from 'nitropack/runtime'
import { configureNuxtDrizzleServer } from '../utils/configure'

configureNuxtDrizzleServer()

export default defineNitroPlugin((nitroApp) => {
  installRstoreDrizzleRealtimePublishing()

  // Force-close every realtime peer when Nitro shuts down. Node's
  // `server.closeAllConnections()` (called by the dev worker) skips upgraded
  // WebSocket sockets, so the subsequent `listener.close()` would otherwise
  // hang waiting for sockets that the browser keeps alive via auto-reconnect
  // — that is exactly what causes `nuxt dev` to freeze on config-change
  // restarts. Closing the peers ourselves lets `listener.close()` settle.
  nitroApp.hooks.hook('close', () => {
    closeAllRstoreDrizzlePeers()
  })
})
