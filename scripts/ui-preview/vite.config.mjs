import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { URL, fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

/**
 * Puts the page styles of the app's own `src/renderer/index.html` into the preview page, so it lays out exactly like
 * the real window. A copy would drift: one of the failures this harness exists for only showed with those styles.
 */
function rendererStyles(repo) {
  return {
    name: 'renderer-index-styles',
    transformIndexHtml: (html) =>
      html.replace(
        '<!--renderer-styles-->',
        readFileSync(`${repo}src/renderer/index.html`, 'utf8').match(/<style>[\s\S]*?<\/style>/)[0]
      )
  }
}

/** The preview server: port 5199, root at this folder, free to read the whole repository. */
function previewConfig() {
  const repo = fileURLToPath(new URL('../..', import.meta.url))
  return defineConfig({
    root: fileURLToPath(new URL('.', import.meta.url)),
    plugins: [react(), rendererStyles(repo)],
    server: { port: 5199, strictPort: true, fs: { allow: [repo] } }
  })
}

export default previewConfig()
