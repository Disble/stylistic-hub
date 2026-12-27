import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'
import { mainExternals } from './scripts/build-config/electron-vite'

export default defineConfig({
  main: {
    build: {
      // transcribe-cpp resolves its native package relative to its own ESM entry.
      rollupOptions: { external: [...mainExternals, 'transcribe-cpp'] }
    }
  },
  preload: {
    build: {
      // Sandboxed preload scripts must be CommonJS.
      rollupOptions: {
        external: ['electron'],
        output: { format: 'cjs', entryFileNames: '[name].cjs' }
      }
    }
  },
  renderer: { plugins: [react()] }
})
