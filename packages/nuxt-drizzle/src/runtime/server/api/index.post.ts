import { configureNuxtDrizzleServer } from '../utils/configure'

configureNuxtDrizzleServer()
export { createHandler as default } from '@rstore/drizzle/server'
