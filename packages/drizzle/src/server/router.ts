import type { Router } from 'h3'
import { createRouter } from 'h3'
import { batchHandler } from './handlers/batch'
import { createHandler } from './handlers/create'
import { deleteHandler } from './handlers/delete'
import { findManyHandler } from './handlers/find-many'
import { findOneHandler } from './handlers/find-one'
import { updateHandler } from './handlers/update'

/**
 * Creates an h3 router serving the rstore Drizzle REST API:
 *
 * - `POST /_batch`
 * - `GET|POST /:collection`
 * - `GET|PATCH|DELETE /:collection/:key`
 *
 * Mount it under the client plugin's `apiPath`, e.g.
 * `app.use('/api/rstore', router.handler)`.
 */
export function createRstoreDrizzleRouter(): Router {
  return createRouter()
    .post('/_batch', batchHandler)
    .get('/:collection', findManyHandler)
    .post('/:collection', createHandler)
    .get('/:collection/:key', findOneHandler)
    .patch('/:collection/:key', updateHandler)
    .delete('/:collection/:key', deleteHandler)
}
