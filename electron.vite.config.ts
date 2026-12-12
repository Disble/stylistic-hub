import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'
import { mainExternals } from './scripts/build-config/electron-vite'

export default defineConfig({
  main: {
    build: {
      rollupOptions: { external: mainExternals }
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
