import { createServer } from 'node:http'
import {
  createDrizzleServer,
  createRstoreDrizzleRouter,
  installRstoreDrizzleRealtimePublishing,
  rstoreDrizzleWebSocketHooks,
} from '@rstore/drizzle/server'
import nodeAdapter from 'crossws/adapters/node'
import { drizzle } from 'drizzle-orm/libsql'
import { createApp, toNodeListener } from 'h3'
import * as schema from './schema.ts'

const port = 3000

// `schema` must be given to drizzle() for the relational query API.
const db = drizzle({ schema, connection: 'file:.db.sqlite' })
await db.$client.execute('create table if not exists todos (id text primary key, title text not null, completed integer not null default 0)')

await createDrizzleServer({ schema, dialect: 'sqlite', useDrizzle: () => db })

// REST API, mounted on the client plugin's `apiPath`.
const app = createApp()
app.use('/api/rstore', createRstoreDrizzleRouter().handler)
const server = createServer(toNodeListener(app))

// Realtime: publish mutations and serve the WebSocket endpoint.
installRstoreDrizzleRealtimePublishing()
const ws = nodeAdapter({ hooks: rstoreDrizzleWebSocketHooks })
server.on('upgrade', (request, socket, head) => {
  if (request.url === '/api/rstore-realtime/ws') {
    ws.handleUpgrade(request, socket, head)
  }
})

server.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`)
})
