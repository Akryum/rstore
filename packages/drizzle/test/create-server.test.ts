import { createApp, toWebHandler } from 'h3'
import SuperJSON from 'superjson'
import { beforeEach, describe, expect, it } from 'vitest'
import { createDrizzleServer, createRstoreDrizzleRouter } from '../src/server'
import * as schema from './fixtures/project/schema'

/** Queries captured by the fake Drizzle database. */
const findManyCalls: any[] = []

/** Fake database exposing the relational query API the handlers read through. */
const fakeDb: any = {
  query: {
    todos: {
      findMany: async (query: any) => {
        findManyCalls.push(query)
        return [{ id: 1, title: 'write docs', userId: 2 }]
      },
    },
  },
}

/** Calls the REST API like a client would, through a real h3 app. */
function createClient() {
  const app = createApp()
  app.use('/api/rstore', createRstoreDrizzleRouter().handler)
  const handle = toWebHandler(app)
  return (path: string, params: unknown = {}) => {
    const query = encodeURIComponent(SuperJSON.stringify(params))
    return handle(new Request(`http://localhost/api/rstore${path}?superjson=${query}`))
  }
}

describe('createDrizzleServer', () => {
  beforeEach(async () => {
    findManyCalls.length = 0
    await createDrizzleServer({ schema, dialect: 'sqlite', useDrizzle: () => fakeDb })
  })

  it('serves the schema tables through the REST router, with relation includes derived from the schema', async () => {
    const get = createClient()

    const response = await get('/todos', { include: { user: true } })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([{ id: 1, title: 'write docs', userId: 2 }])
    // The `user` relation exists only because it was read from the schema's `relations()`.
    expect(findManyCalls).toHaveLength(1)
    expect(findManyCalls[0].with).toEqual({ user: true })
    // The default query limit is applied when the client sends none.
    expect(findManyCalls[0].limit).toBe(1000)
  })

  it('ignores includes that are not relations of the collection and rejects unknown collections', async () => {
    const get = createClient()

    await get('/todos', { include: { secrets: true } })
    const unknown = await get('/nope')

    expect(findManyCalls[0].with).toBeUndefined()
    expect(unknown.status).toBe(404)
  })
})
