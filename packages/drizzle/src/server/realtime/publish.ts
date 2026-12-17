import process from 'node:process'
import { createHLCClock, setDefaultClock } from '@rstore/core'
import { getHeader } from 'h3'
import { rstoreDrizzleHooks } from '../utils/hooks'
import { publishRstoreDrizzleRealtimeUpdate } from '../utils/realtime'
import { CLIENT_ID_HEADER } from './utils/protocol'

/**
 * Install a dedicated server HLC so every realtime publish gets a
 * deterministically-ordered timestamp. A stable `nodeId` (from
 * `RSTORE_DRIZZLE_NODE_ID`, falling back to a process-bound random) keeps
 * tiebreaks consistent across in-flight frames within the same process.
 */
function installServerHLC() {
  const nodeId = process.env.RSTORE_DRIZZLE_NODE_ID
    ?? `rstore-drizzle:${Math.random().toString(16).slice(2, 10)}`
  setDefaultClock(createHLCClock(nodeId))
}

/**
 * Wires the REST mutation hooks to the realtime pub/sub: every successful
 * create / update / delete served by the handlers is published to the
 * subscribed peers (skipping the originating client).
 *
 * Call it once at server startup, next to mounting the WebSocket hooks.
 */
export function installRstoreDrizzleRealtimePublishing() {
  installServerHLC()

  rstoreDrizzleHooks.hook('index.post.after', async ({ event, collection, result }) => {
    publishRstoreDrizzleRealtimeUpdate({
      type: 'created',
      collection,
      record: result,
      originClientId: getHeader(event, CLIENT_ID_HEADER),
    })
  })

  rstoreDrizzleHooks.hook('item.patch.after', async ({ event, collection, key, result, previousRecord }) => {
    publishRstoreDrizzleRealtimeUpdate({
      type: 'updated',
      collection,
      key,
      record: result,
      previousRecord,
      originClientId: getHeader(event, CLIENT_ID_HEADER),
    })
  })

  rstoreDrizzleHooks.hook('item.delete.after', async ({ event, collection, key, result }) => {
    publishRstoreDrizzleRealtimeUpdate({
      type: 'deleted',
      collection,
      key,
      record: result,
      originClientId: getHeader(event, CLIENT_ID_HEADER),
    })
  })
}
