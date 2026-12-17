import { rstoreDrizzleWebSocketHooks } from '@rstore/drizzle/server'
import { defineWebSocketHandler } from 'h3'
import { configureNuxtDrizzleServer } from '../utils/configure'

configureNuxtDrizzleServer()

export default defineWebSocketHandler(rstoreDrizzleWebSocketHooks)
