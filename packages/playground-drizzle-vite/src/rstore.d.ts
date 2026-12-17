import type { VueStore } from '@rstore/vue'
import type { schema } from 'virtual:rstore-drizzle'

declare module '@rstore/vue' {
  export function useStore(): VueStore<typeof schema>
}
