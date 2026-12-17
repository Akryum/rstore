import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const todos = sqliteTable('todos', {
  id: text().primaryKey(),
  title: text().notNull(),
  completed: integer().notNull().default(0),
})
