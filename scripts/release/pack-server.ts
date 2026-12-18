// Packs out/server/ (from `bun run build:server`) as the signed server component of a release
// (docs/signed-releases.md), run by semantic-release's prepare step in `release:server`. Usage:
//   bun scripts/release/pack-server.ts --version <version> --channel <stable|beta> [--out <dir>]
import { parseArgs } from 'node:util'
import { SERVER_API } from '../../src/shared/hub-origin'
import type { Component } from '../../src/shared/signing/documents'
import { keyFromEnv } from '../keys/key-list'
import { packComponent } from './pack-component'
import { currentSchemaVersion } from './pack-server/pack-server.helpers'

/** Packs out/server/ as the signed server component of a release. */
export async function packServer(): Promise<void> {
  // The command line: the version and channel semantic-release computed, and where the assets go.
  const { values } = parseArgs({
    options: {
      version: { type: 'string' },
      channel: { type: 'string' },
      out: { type: 'string', default: 'out/server-release' }
    }
  })
  const schemaVersion = currentSchemaVersion()
  // The server release's version.
  const version = values.version ?? ''
  // The packed zip and the signed component.json describing it.
  const { zip, component } = await packComponent(
    {
      dir: 'out/server',
      out: values.out,
      id: 'server',
      kind: 'server',
      version,
      channel: values.channel as Component['channel'],
      requires: {},
      // minReaderSchema equals schemaVersion until expand/contract migrations record their own (roadmap M4).
      provides: { api: SERVER_API, schemaVersion, minReaderSchema: schemaVersion },
      releaseNotes: `https://github.com/Disble/stylistic-hub/releases/tag/server-v${version}`
    },
    keyFromEnv('STYLISTIC_COMPONENT_KEY')
  )
  console.log(`${zip}: ${component.size} bytes, sha256 ${component.sha256}, schema ${schemaVersion}`)
}

await packServer()
