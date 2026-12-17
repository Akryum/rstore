import type { DrizzleServerConfig } from '../../src/server/config'

/**
 * Registers a server config on the *current* module graph. Tests that call
 * `vi.resetModules()` must call it again afterwards: the config lives in
 * module state, like the allow-list and hooks it sits next to.
 *
 * Only `dialect` is required; omitted pieces default to an empty project whose
 * `useDrizzle` throws, so a test that unexpectedly reaches the database fails loudly.
 */
export async function configureTestServer(config: Partial<DrizzleServerConfig> & Pick<DrizzleServerConfig, 'dialect'>): Promise<void> {
  const { configureDrizzleServer } = await import('../../src/server/config')
  configureDrizzleServer({
    tables: {},
    collectionMetas: {},
    collectionRelations: {},
    useDrizzle: () => {
      throw new Error('no db in this test')
    },
    ...config,
  })
}
