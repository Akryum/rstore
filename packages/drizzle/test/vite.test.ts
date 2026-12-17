import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { buildSchema, runBuildStart, runConfigResolved, runLoad } from '../../vite-monospace/test/utils/vite'

const projectRoot = fileURLToPath(new URL('./fixtures/project', import.meta.url))
const tempDirs: string[] = []

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map(dir => rm(dir, { force: true, recursive: true })))
})

/** Loads the plugin on the fixture project the way Vite does: config resolved, then build start. */
async function setup(options: Parameters<typeof import('../src/vite').rstoreDrizzle>[0] = {}) {
  const { rstoreDrizzle } = await import('../src/vite')
  const plugin = rstoreDrizzle({ dts: false, ...options })
  runConfigResolved(plugin, projectRoot)
  const watched = await runBuildStart(plugin)
  return { plugin, watched }
}

describe('rstoreDrizzle vite plugin', () => {
  it('serves collections derived from the Drizzle schema to a real Vite build', async () => {
    const { plugin } = await setup({ scopeId: 'my-scope' })
    const outDir = await mkdtemp(join(tmpdir(), 'rstore-drizzle-'))
    tempDirs.push(outDir)

    const schema = await buildSchema(outDir, plugin, 'virtual:rstore-drizzle/schema')

    expect(schema.map(collection => collection.name).sort()).toEqual(['memberships', 'todos', 'users'])
    expect(schema.every(collection => collection.scopeId === 'my-scope')).toBe(true)
    const [users, todos, memberships] = ['users', 'todos', 'memberships'].map(name => schema.find(collection => collection.name === name))
    expect(todos.meta).toEqual({ table: 'todos', primaryKeys: ['id'] })
    expect(todos.getKey({ id: 7 })).toBe(7)
    expect(memberships.meta.primaryKeys).toEqual(['orgId', 'userId'])
    expect(memberships.getKey({ orgId: 'acme', userId: 3 })).toBe('acme::3')
    // `one` side comes from the explicit foreign key, `many` side is inverted from it.
    expect(todos.relations.user.to).toEqual({ users: { on: { id: 'userId' } } })
    expect(users.relations.todos).toEqual({ to: { todos: { on: { userId: 'id' } } }, many: true })
  })

  it('bakes the plugin options and the schema dialect into the plugin module', async () => {
    const { plugin } = await setup({
      apiPath: '/custom/api',
      cacheScopeFields: { todos: 'userId' },
    })

    const code = await runLoad(plugin, 'virtual:rstore-drizzle/plugin')

    expect(code).toContain('apiPath: "/custom/api"')
    expect(code).toContain('dialect: "sqlite"')
    expect(code).toContain('cacheScopeFields: {"todos":"userId"}')
    expect(code).not.toContain('createDrizzleRealtimePlugin')
  })

  it('only exposes the realtime plugin when ws is enabled', async () => {
    const { plugin } = await setup({ ws: { clientEndpoint: 'ws://localhost:3000/ws', heartbeatInterval: 5000 } })

    const code = await runLoad(plugin, 'virtual:rstore-drizzle/plugin')
    const index = await runLoad(plugin, 'virtual:rstore-drizzle')

    expect(code).toContain('wsClientEndpoint: "ws://localhost:3000/ws"')
    expect(code).toContain('wsHeartbeatInterval: 5000')
    expect(index).toContain('drizzleRealtimePlugin')
  })

  it('watches the Drizzle config and the schema file it points to', async () => {
    const { watched } = await setup()

    expect(watched).toEqual([
      join(projectRoot, 'drizzle.config.ts'),
      join(projectRoot, 'schema.ts'),
    ])
  })

  it('types every collection item with the row inferred from its table', async () => {
    const outDir = await mkdtemp(join(tmpdir(), 'rstore-drizzle-'))
    tempDirs.push(outDir)
    const dts = join(outDir, 'rstore-drizzle.d.ts')
    await setup({ dts })

    const declarations = await readFile(dts, 'utf8')

    expect(declarations).toContain('declare module \'virtual:rstore-drizzle/schema\'')
    expect(declarations).toContain('typeof drizzleSchema.todos.$inferSelect')
    expect(declarations).toContain('import type * as drizzleSchema from "')
  })
})
