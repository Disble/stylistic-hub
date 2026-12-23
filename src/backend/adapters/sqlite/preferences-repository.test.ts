import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDatabase } from './database'
import { SqlitePreferencesRepository } from './preferences-repository'

/** Fresh folder for each test's database file. */
let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-prefs-'))
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

/** Opens the repository on this test's database file. */
function open() {
  const db = openDatabase(join(dir, 'stylistic.db'))
  return { db, repository: new SqlitePreferencesRepository(db) }
}

describe('SqlitePreferencesRepository', () => {
  it('has no correction instructions until some are saved', () => {
    const { db, repository } = open()

    expect(repository.getCorrectionInstructions()).toBeNull()
    db.close()
  })

  it('keeps saved instructions across connections, trimmed', () => {
    const first = open()
    expect(first.repository.setCorrectionInstructions('  Prefiero comillas angulares.\n')).toBe(
      'Prefiero comillas angulares.'
    )
    first.db.close()

    const second = open()
    expect(second.repository.getCorrectionInstructions()).toBe('Prefiero comillas angulares.')
    second.db.close()
  })

  it('clears the instructions with null or blank text', () => {
    const { db, repository } = open()
    repository.setCorrectionInstructions('Algo.')

    expect(repository.setCorrectionInstructions('   ')).toBeNull()
    expect(repository.getCorrectionInstructions()).toBeNull()
    repository.setCorrectionInstructions('Algo.')
    expect(repository.setCorrectionInstructions(null)).toBeNull()
    db.close()
  })

  it('has fast mode off until it is switched on, with no preferences row yet', () => {
    const { db, repository } = open()

    expect(repository.getFastMode()).toBe(false)
    db.close()
  })

  it('keeps the fast mode switch across connections, apart from the correction instructions', () => {
    const first = open()
    first.repository.setCorrectionInstructions('Respeta el voseo')
    expect(first.repository.setFastMode(true)).toBe(true)
    first.db.close()

    const second = open()
    expect(second.repository.getFastMode()).toBe(true)
    expect(second.repository.getCorrectionInstructions()).toBe('Respeta el voseo')
    expect(second.repository.setFastMode(false)).toBe(false)
    second.repository.setCorrectionInstructions(null)
    expect(second.repository.getFastMode()).toBe(false)
    second.db.close()
  })

  it('saves the switch before any instructions exist, leaving them empty', () => {
    const { db, repository } = open()

    repository.setFastMode(true)

    expect(repository.getCorrectionInstructions()).toBeNull()
    db.close()
  })

  it('has both developer switches off until they are switched on, with no preferences row yet', () => {
    const { db, repository } = open()

    expect(repository.getDeveloperSwitches()).toEqual({ metrics: false, experiments: false })
    db.close()
  })

  it('keeps each developer switch across connections, changing one without touching the other', () => {
    const first = open()
    first.repository.setCorrectionInstructions('Respeta el voseo')
    first.repository.setFastMode(true)
    expect(first.repository.setDeveloperSwitches({ metrics: true })).toEqual({
      metrics: true,
      experiments: false
    })
    first.db.close()

    const second = open()
    expect(second.repository.getDeveloperSwitches()).toEqual({ metrics: true, experiments: false })
    expect(second.repository.setDeveloperSwitches({ experiments: true })).toEqual({
      metrics: true,
      experiments: true
    })
    expect(second.repository.setDeveloperSwitches({ metrics: false })).toEqual({
      metrics: false,
      experiments: true
    })
    expect(second.repository.getCorrectionInstructions()).toBe('Respeta el voseo')
    expect(second.repository.getFastMode()).toBe(true)
    second.db.close()
  })

  it('saves a developer switch before any instructions exist, leaving them empty', () => {
    const { db, repository } = open()

    repository.setDeveloperSwitches({ experiments: true })

    expect(repository.getCorrectionInstructions()).toBeNull()
    expect(repository.getFastMode()).toBe(false)
    db.close()
  })
})
