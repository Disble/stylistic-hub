// Changes the signed key list with the root key (docs/keys.md): rotates one online key or revokes one. Run it
// through update-key-list.ps1, which asks for the root passphrase and keeps it out of its log. A rotation sets the
// new private key as the target's GitHub secret through gh's stdin, never a file, and keeps the old key listed
// until a later --revoke, once no current release depends on it. Both bump `version`, reset
// `expires` (+13 months) and sign with the root key; commit keys/ afterwards, and the catalog job publishes it.
// Usage: bun scripts/keys/update-key-list.ts (--rotate <catalog|stylistic-hub|stylistic-addon|stylistic-addon-legacy|stylistic-modules> | --revoke <keyId>)
//   [--root <encrypted root key>] [--public <dir>]
import { createPrivateKey, type KeyObject } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { keyListSchema, type KeyList } from '../../src/shared/signing/documents'
import { listExpiry, setGitHubSecret, signKeyList, type OnlineKeyTarget } from './key-list'
import { changedKeys } from './update-key-list/update-key-list.helpers'
import type { KeyListChange } from './update-key-list/update-key-list.types'

/** The next key list after `change`, signed by the root key. */
export function updateKeyList(
  list: KeyList,
  change: KeyListChange,
  rootPrivateKey: KeyObject,
  now: Date,
  setSecret: (target: OnlineKeyTarget, pem: string) => void
): { list: KeyList; signature: string } {
  const next = {
    version: list.version + 1,
    expires: listExpiry(now),
    keys: changedKeys(list.keys, change, setSecret)
  }
  return { list: next, signature: signKeyList(next, rootPrivateKey) }
}

if (import.meta.main) {
  const { values } = parseArgs({
    options: {
      rotate: { type: 'string' },
      revoke: { type: 'string' },
      root: { type: 'string', default: join(homedir(), 'stylistic-root-keys', 'root.key.pem') },
      public: { type: 'string', default: 'keys' }
    }
  })
  const change: KeyListChange | undefined = values.rotate
    ? { rotate: values.rotate }
    : values.revoke
      ? { revoke: values.revoke }
      : undefined
  if (!change) throw new Error('Pass --rotate <target> or --revoke <keyId>')
  const root = createPrivateKey({
    key: readFileSync(values.root, 'utf8'),
    passphrase: process.env.STYLISTIC_ROOT_PASSPHRASE ?? ''
  })
  const file = join(values.public, 'keys.json')
  const current = keyListSchema.parse(JSON.parse(readFileSync(file, 'utf8')))
  const { list, signature } = updateKeyList(current, change, root, new Date(), setGitHubSecret)
  writeFileSync(file, `${JSON.stringify(list, null, 2)}\n`)
  writeFileSync(join(values.public, 'keys.json.sig'), `${signature}\n`)
  console.log(`Key list: ${file} (version ${list.version}, expires ${list.expires})`)
  for (const entry of list.keys)
    console.log(`  ${entry.id} ${entry.role}${entry.scope ? ` ${entry.scope}` : ''}`)
}
