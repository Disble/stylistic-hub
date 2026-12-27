import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('the files the installer packs', () => {
  // The release job builds the server and then the hub in one checkout, so the server's output is still there.
  it.each(['server', 'server-release'])('leave out what the server release wrote to out/%s', (folder) => {
    expect(readFileSync('electron-builder.yml', 'utf8')).toContain(`  - '!out/${folder}/**'\n`)
  })

  it('leave out the source maps of the dependencies, and every language the hub does not speak', () => {
    const config = readFileSync('electron-builder.yml', 'utf8')

    expect(config).toContain("  - '!node_modules/**/*.map'\n")
    expect(config).toMatch(/^electronLanguages:\n {2}- en-US\n {2}- es\n {2}- es-419\n/m)
  })

  it('are compressed as one download, since the hub never updates by parts', () => {
    expect(readFileSync('electron-builder.yml', 'utf8')).toContain('  differentialPackage: false\n')
    expect(readFileSync('src/main/updates/self-update-electron.ts', 'utf8')).toContain(
      'disableDifferentialDownload = true'
    )
  })
})
