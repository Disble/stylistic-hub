import { defineConfig } from 'vite'
import { serverExternals } from './scripts/build-config/vite-server'

// The backend as the server component (docs/signed-releases.md): one bundled entry in out/server/.
export default defineConfig({
  build: {
    ssr: 'src/backend/entry.ts',
    outDir: 'out/server',
    emptyOutDir: true,
    target: 'node24',
    rollupOptions: { external: serverExternals, output: { entryFileNames: 'entry.js' } }
  },
  ssr: { noExternal: true }
})
