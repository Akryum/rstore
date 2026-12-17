/** Options accepted by {@link createDrizzleRealtimePlugin}. */
export interface DrizzleRealtimePluginOptions {
  /**
   * Scope id under which the plugin registers. Must match the REST plugin.
   * @default 'rstore-drizzle'
   */
  scopeId?: string
  /** URL (or path) of the realtime WebSocket endpoint. */
  wsClientEndpoint: string
  /**
   * Heartbeat interval in milliseconds.
   * @default 10000
   */
  wsHeartbeatInterval?: number
  /**
   * Auto-reconnect configuration forwarded to `useWebSocket`.
   * @default true
   */
  wsAutoReconnect?: boolean | { retries?: number, delay?: number }
}
