import type { TableConfig } from 'drizzle-orm'
import type { getTableConfig as mysqlGetTableConfig } from 'drizzle-orm/mysql-core'
import type { getTableConfig as pgGetTableConfig } from 'drizzle-orm/pg-core'
import type { getTableConfig as singleStoreGetTableConfig } from 'drizzle-orm/singlestore-core'
import type { getTableConfig as sqliteGetTableConfig } from 'drizzle-orm/sqlite-core'

/** Table config as returned by any dialect's `getTableConfig`. */
export type AllTableConfig = TableConfig & (
  ReturnType<typeof pgGetTableConfig>
  | ReturnType<typeof mysqlGetTableConfig>
  | ReturnType<typeof sqliteGetTableConfig>
  | ReturnType<typeof singleStoreGetTableConfig>
)

/** Column of any dialect's table config. */
export type Column = AllTableConfig['columns'][number]

/** The subset of a drizzle-kit config the codegen reads. */
export interface DrizzleConfigLike {
  /** Drizzle SQL dialect. */
  dialect: string
  /** Schema file path(s); only a single file is supported. */
  schema?: string | string[]
}
