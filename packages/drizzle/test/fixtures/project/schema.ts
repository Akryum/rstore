import { relations } from 'drizzle-orm'
import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const users = sqliteTable('users', {
  id: integer('id').primaryKey(),
  name: text('name'),
})

export const todos = sqliteTable('todos', {
  id: integer('id').primaryKey(),
  title: text('title'),
  userId: integer('user_id').references(() => users.id),
})

// Composite primary key: the client key is the `::`-joined columns.
export const memberships = sqliteTable('memberships', {
  orgId: text('org_id'),
  userId: integer('user_id'),
}, table => [primaryKey({ columns: [table.orgId, table.userId] })])

export const usersRelations = relations(users, ({ many }) => ({
  todos: many(todos),
}))

export const todosRelations = relations(todos, ({ one }) => ({
  user: one(users, { fields: [todos.userId], references: [users.id] }),
}))
