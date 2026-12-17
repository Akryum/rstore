import { defineBuildConfig } from 'unbuild'

export default defineBuildConfig({
  entries: [
    'src/index',
    'src/server/index',
    'src/schema/index',
    'src/vite/index',
    'src/realtime-protocol',
  ],
  declaration: true,
  sourcemap: true,
  externals: ['vue', 'drizzle-orm', 'vite', '@standard-schema/spec'],
})
