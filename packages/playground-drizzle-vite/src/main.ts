import { createStore, RstorePlugin } from '@rstore/vue'
import { drizzlePlugin, drizzleRealtimePlugin, schema } from 'virtual:rstore-drizzle'
import { createApp } from 'vue'
import App from './App.vue'

const store = await createStore({
  schema,
  plugins: [drizzlePlugin, drizzleRealtimePlugin],
})

createApp(App)
  .use(RstorePlugin, { store })
  .mount('#app')
