import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDatabase } from './database'
import { SqliteStepSettingsRepository } from './step-settings-repository'

/** Fresh folder for each test's database file. */
let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-steps-'))
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

/** Opens the repository on this test's database file. */
function open() {
  const db = openDatabase(join(dir, 'stylistic.db'))
  return { db, repository: new SqliteStepSettingsRepository(db) }
}

describe('SqliteStepSettingsRepository', () => {
  it('has no settings until some are saved', () => {
    const { db, repository } = open()

    expect(repository.all()).toEqual({})
    db.close()
  })

  it('keeps each value as JSON by step and option across connections', () => {
    const first = open()
    first.repository.set('correction', 'model', 'openai/gpt-5')
    first.repository.set('correction', 'groups', { spelling: false })
    first.repository.set('feedback', 'model', 'groq/llama')
    first.db.close()

    const second = open()
    expect(second.repository.all()).toEqual({
      correction: { model: 'openai/gpt-5', groups: { spelling: false } },
      feedback: { model: 'groq/llama' }
    })
    second.db.close()
  })

  it('replaces the value of a step and option, never adding a second row', () => {
    const { db, repository } = open()
    repository.set('correction', 'model', 'a/b')

    repository.set('correction', 'model', 'c/d')

    expect(repository.all()).toEqual({ correction: { model: 'c/d' } })
    db.close()
  })

  it('skips a value that is not JSON, so one broken row never stops a model call', () => {
    const { db, repository } = open()
    repository.set('correction', 'model', 'openai/gpt-5.4')
    db.prepare(
      "INSERT INTO step_settings (step, option, value) VALUES ('feedback', 'model', '{not json')"
    ).run()

    expect(repository.all()).toEqual({ correction: { model: 'openai/gpt-5.4' } })
    db.close()
  })

  it('deletes one setting and leaves the others', () => {
    const { db, repository } = open()
    repository.set('correction', 'model', 'a/b')
    repository.set('correction', 'groups', {})

    repository.delete('correction', 'model')
    repository.delete('nothing', 'here')

    expect(repository.all()).toEqual({ correction: { groups: {} } })
    db.close()
  })

  it('deletes the model of every step and nothing else', () => {
    const { db, repository } = open()
    repository.set('correction', 'model', 'a/b')
    repository.set('feedback', 'model', 'c/d')
    repository.set('correction', 'groups', { spelling: true })

    repository.deleteModels()

    expect(repository.all()).toEqual({ correction: { groups: { spelling: true } } })
    db.close()
  })
})
