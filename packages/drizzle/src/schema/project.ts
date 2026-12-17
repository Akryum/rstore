import type { Jiti } from 'jiti'
import type { DrizzleConfigLike } from './types'
import { createJiti } from 'jiti'
import path from 'pathe'

/** The resolved Drizzle project: its config and the absolute schema file path. */
export interface DrizzleProject {
  /** Loaded drizzle-kit config. */
  drizzleConfig: DrizzleConfigLike
  /** Absolute path of the schema file. */
  drizzleSchemaPath: string
  /** Absolute path of the drizzle config file. */
  drizzleConfigFullPath: string
}

/** Default drizzle-kit config file name, relative to the project root. */
export const DEFAULT_DRIZZLE_CONFIG_PATH = 'drizzle.config.ts'

/**
 * Validates a loaded drizzle-kit config and resolves its schema path.
 *
 * @param drizzleConfig The loaded config (default export of `drizzle.config.ts`).
 * @param rootDir Project root the schema path is relative to.
 * @returns The absolute schema file path.
 */
function resolveSchemaPath(drizzleConfig: DrizzleConfigLike | undefined, rootDir: string): string {
  if (!drizzleConfig) {
    throw new Error('No drizzle config found')
  }
  if (typeof drizzleConfig.schema !== 'string') {
    throw new TypeError('Drizzle schema must be a single file path')
  }
  return path.resolve(rootDir, drizzleConfig.schema)
}

/**
 * Loads `drizzle.config.ts` with jiti and resolves the schema file it points to.
 *
 * @param options Project root, config path and an optional shared jiti instance.
 * @param options.rootDir Project root directory.
 * @param options.drizzleConfigPath Config path, relative to `rootDir`.
 * @param options.jiti Jiti instance shared with the collections loader.
 */
export async function loadDrizzleProject({
  rootDir,
  drizzleConfigPath = DEFAULT_DRIZZLE_CONFIG_PATH,
  jiti = createJiti(import.meta.url, { moduleCache: false }),
}: {
  /** Project root directory. */
  rootDir: string
  /** Config path, relative to `rootDir` (or absolute). */
  drizzleConfigPath?: string
  /** Jiti instance, shared with the collections loader so both see fresh modules. */
  jiti?: Jiti
}): Promise<DrizzleProject> {
  const drizzleConfigFullPath = path.resolve(rootDir, drizzleConfigPath)
  const drizzleConfig = (await jiti.import(drizzleConfigFullPath) as { default: DrizzleConfigLike }).default
  return {
    drizzleConfig,
    drizzleSchemaPath: resolveSchemaPath(drizzleConfig, rootDir),
    drizzleConfigFullPath,
  }
}

/**
 * Synchronous best-effort variant of {@link loadDrizzleProject} that only
 * resolves the schema path. Used to register watch files before the async
 * load ran; returns `undefined` when the config cannot be read synchronously.
 *
 * @param options Project root and config path.
 * @param options.rootDir Project root directory.
 * @param options.drizzleConfigPath Config path, relative to `rootDir`.
 */
export function resolveDrizzleSchemaPathSync({
  rootDir,
  drizzleConfigPath = DEFAULT_DRIZZLE_CONFIG_PATH,
}: {
  /** Project root directory. */
  rootDir: string
  /** Config path, relative to `rootDir` (or absolute). */
  drizzleConfigPath?: string
}): string | undefined {
  try {
    const jiti = createJiti(import.meta.url, { moduleCache: false })
    const loaded = jiti(path.resolve(rootDir, drizzleConfigPath)) as { default?: DrizzleConfigLike }
    return resolveSchemaPath(loaded.default ?? (loaded as unknown as DrizzleConfigLike), rootDir)
  }
  catch {
    return undefined
  }
}
