import { configureNuxtDrizzleServer } from '../utils/configure'

configureNuxtDrizzleServer()
export { findManyHandler as default } from '@rstore/drizzle/server'
