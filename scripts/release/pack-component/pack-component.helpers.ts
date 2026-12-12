import { createHash, type KeyObject } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { componentSchema, type Component } from '../../../src/shared/signing/documents'
import { signEnvelope } from '../../keys/key-list'
import type { ReleaseOptions } from './pack-component.types'

/** Writes the signed `component.json` pinning `artifact` into `out`; returns it. */
export function describeArtifact(
  { out, ...release }: ReleaseOptions,
  artifact: string,
  maxUncompressedSize: number,
  privateKey: KeyObject
): Component {
  const bytes = readFileSync(artifact)
  const component = componentSchema.parse({
    ...release,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    size: bytes.length,
    maxUncompressedSize
  })
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, 'component.json'), `${JSON.stringify(component, null, 2)}\n`)
  writeFileSync(
    join(out, 'component.json.sig'),
    `${JSON.stringify(signEnvelope(component, privateKey), null, 2)}\n`
  )
  return component
}
