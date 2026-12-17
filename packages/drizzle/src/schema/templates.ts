import type { Collection } from '@rstore/shared'

/**
 * Generates the runtime module exporting `collection<N>` objects, shared by
 * the Nuxt template and the Vite `schema` virtual module.
 *
 * @param collections Collections derived from the Drizzle schema.
 */
export function createCollectionsTemplate(collections: Collection[]): string {
  return collections.map((collection, index) => {
    let code = `export const collection${index} = {`
    code += `name: '${collection.name}',`
    code += `scopeId: '${collection.scopeId}',`
    code += `meta: ${JSON.stringify(collection.meta)},`
    if (collection.relations) {
      code += `relations: ${JSON.stringify(collection.relations)},`
    }
    code += `getKey: (item) => ${getKeyExpression(collection)},`
    code += `}`
    return code
  }).join('\n')
}

/**
 * Generates the typed collections module (Nuxt type template): each
 * collection is typed with the row type inferred from its Drizzle table.
 *
 * @param drizzleSchemaPath Module specifier of the Drizzle schema.
 * @param collections Collections derived from the Drizzle schema.
 */
export function createCollectionsTypeTemplate(drizzleSchemaPath: string, collections: Collection[]): string {
  return `import { withItemType } from '@rstore/vue'
import * as schema from '${drizzleSchemaPath}'

${collections.map((collection, index) => {
  let code = `export const collection${index} = withItemType<typeof schema.${collection.name}.$inferSelect>().defineCollection({`
  code += `name: '${collection.name}',`
  code += `meta: ${JSON.stringify(collection.meta)},`
  if (collection.relations) {
    code += `relations: ${JSON.stringify(collection.relations)},`
  }
  code += `})`
  return code
}).join('\n')}
`
}

/** `getKey` body: the primary keys joined with `::`, or `item.id`. */
function getKeyExpression(collection: Collection): string {
  const primaryKeys = collection.meta?.primaryKeys
  return primaryKeys?.length
    ? `(${primaryKeys.map(key => `item.${key}`).join(` + '::' + `)})`
    : 'item.id'
}
