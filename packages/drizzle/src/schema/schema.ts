import type { Collection } from '@rstore/shared'
import type { Table } from 'drizzle-orm'
import type { Jiti } from 'jiti'
import type { AllTableConfig, Column, DrizzleConfigLike } from './types'
import { getTableName, is, isTable, Relations } from 'drizzle-orm'
import { applyDrizzleRelations } from './relations'

interface DrizzleTableEntry {
  /** Schema export key. */
  key: string
  /** Drizzle table object. */
  table: Table
  /** Database table name. */
  tableName: string
  /** Dialect-specific table config. */
  config: AllTableConfig | undefined
}

/**
 * Derives rstore collections (name, table meta, primary keys and relations)
 * from the exports of a Drizzle schema module.
 *
 * @param options Schema module exports, dialect and plugin scope id.
 * @param options.schema Schema module exports.
 * @param options.dialect Drizzle SQL dialect.
 * @param options.scopeId Scope id assigned to every collection.
 */
export async function createCollectionsFromSchema({
  schema,
  dialect,
  scopeId,
}: {
  /** Schema module exports (tables and `relations()` declarations). */
  schema: Record<string, any>
  /** Drizzle SQL dialect. */
  dialect: string
  /** Scope id assigned to every collection. */
  scopeId: string
}): Promise<Collection[]> {
  const collections: Collection[] = []
  const collectionsByTable = new WeakMap<Table, Collection>()
  const tables: DrizzleTableEntry[] = []
  const relationsList: Relations[] = []

  for (const key in schema) {
    const schemaItem = schema[key]
    if (isTable(schemaItem)) {
      tables.push({
        key,
        table: schemaItem,
        tableName: getTableName(schemaItem),
        config: await getTableConfigForDialect(dialect, schemaItem),
      })
    }
    else if (is(schemaItem, Relations)) {
      relationsList.push(schemaItem)
    }
  }

  for (const entry of tables) {
    const collection = createCollectionFromTable(entry, scopeId)
    collections.push(collection)
    collectionsByTable.set(entry.table, collection)
  }

  applyDrizzleRelations({
    relationsList,
    collectionsByTable,
    getColumnKey,
  })

  return collections
}

/** Create a deduped collection loader for the configured Drizzle schema file. */
export function createCollectionsLoader({
  jiti,
  drizzleSchemaPath,
  drizzleConfig,
  scopeId,
}: {
  jiti: Jiti
  drizzleSchemaPath: string
  drizzleConfig: DrizzleConfigLike
  scopeId: string
}) {
  return useDedupePromise(async () => {
    const schema = { ...(await jiti.import(drizzleSchemaPath)) as any }
    return createCollectionsFromSchema({ schema, dialect: drizzleConfig.dialect, scopeId })
  })
}

/** Resolve a Drizzle column object back to the table property key. */
export function getColumnKey(table: Table, column: Column) {
  for (const key in table) {
    if (table[key as keyof Table] === column) {
      return key
    }
  }
  return column.name
}

function useDedupePromise<TFn extends () => Promise<any>>(fn: TFn) {
  let promise: ReturnType<TFn> | null = null
  return () => {
    if (!promise) {
      promise = fn() as ReturnType<TFn>
      promise.finally(() => {
        promise = null
      })
    }
    return promise
  }
}

function createCollectionFromTable({ key, table, tableName, config }: DrizzleTableEntry, scopeId: string): Collection {
  return {
    '~type': 'collection',
    'name': key,
    'scopeId': scopeId,
    'meta': {
      table: tableName,
      primaryKeys: config?.primaryKeys?.length
        ? config.primaryKeys[0]!.columns.map(col => getColumnKey(table, col))
        : config?.columns?.filter(col => col.primary).map(col => getColumnKey(table, col)) ?? [],
    },
  }
}

async function getTableConfigForDialect(dialect: string, schemaItem: Table): Promise<AllTableConfig | undefined> {
  switch (dialect) {
    case 'postgresql': {
      const { getTableConfig } = await import('drizzle-orm/pg-core')
      return getTableConfig(schemaItem) as any
    }
    case 'mysql': {
      const { getTableConfig } = await import('drizzle-orm/mysql-core')
      return getTableConfig(schemaItem as any) as any
    }
    case 'sqlite': {
      const { getTableConfig } = await import('drizzle-orm/sqlite-core')
      return getTableConfig(schemaItem) as any
    }
    case 'singlestore': {
      const { getTableConfig } = await import('drizzle-orm/singlestore-core')
      return getTableConfig(schemaItem as any) as any
    }
  }
}
