import { configureNuxtDrizzleServer } from '../utils/configure'

configureNuxtDrizzleServer()
export { batchHandler as default } from '@rstore/drizzle/server'
