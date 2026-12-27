import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('the files the installer packs', () => {
  // The release job builds the server and then the hub in one checkout, so the server's output is still there.
  it.each(['server', 'server-release'])('leave out what the server release wrote to out/%s', (folder) => {
    expect(readFileSync('electron-builder.yml', 'utf8')).toContain(`  - '!out/${folder}/**'\n`)
  })
})
