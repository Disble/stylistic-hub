import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'
import { mainExternals } from './scripts/build-config/electron-vite'

export default defineConfig({
  main: {
    build: {
      // sherpa-onnx-node is an N-API addon beside its platform DLLs: it loads from node_modules at runtime.
      rollupOptions: { external: [...mainExternals, 'sherpa-onnx-node'] }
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
