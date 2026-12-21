import { DuckDBInstance } from '@duckdb/node-api'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createDuckDbFile } from '../file'
import { createDuckDbReader } from './reader'
import { modelSpan, useReaderFile } from './__tests__/fixture'

/** Gives each test its file, recorder and reader. */
const setup = useReaderFile()

describe('createDuckDbReader, one step by its id', () => {
  it('answers a step of an analysis and a step that belongs to none with every column the record keeps', async () => {
    const { recorder, reader } = setup()
    await recorder.recordSpan(
      modelSpan('s1', {
        analysisId: 'a1',
        documentKey: 'doc-1',
        system: 'Eres el agente.',
        input: '<perfil>Perfil</perfil>',
        output: '{"profileMarkdown":"# Nuevo","changeSummary":"Añadido."}',
        images: false
      })
    )
    await recorder.recordSpan(
      modelSpan('s2', {
        analysisId: null,
        documentKey: null,
        step: 'feedback',
        system: 'Eres el agente de comentarios.',
        input: '<comentario>Voseo</comentario>',
        output: '{"status":"ignored","decisionSummary":"Nada."}',
        images: false
      })
    )

    expect(await reader.span('s1')).toMatchObject({
      id: 's1',
      analysisId: 'a1',
      chunkId: null,
      part: null,
      documentKey: 'doc-1',
      step: 'correction',
      kind: 'model',
      system: 'Eres el agente.',
      input: '<perfil>Perfil</perfil>',
      output: '{"profileMarkdown":"# Nuevo","changeSummary":"Añadido."}',
      images: false
    })
    expect(await reader.span('s2')).toMatchObject({
      id: 's2',
      analysisId: null,
      documentKey: null,
      step: 'feedback',
      kind: 'model',
      system: 'Eres el agente de comentarios.',
      input: '<comentario>Voseo</comentario>',
      output: '{"status":"ignored","decisionSummary":"Nada."}',
      images: false
    })
    expect(await reader.span('nope')).toBeUndefined()
  })

  it('answers whether a step carried pictures, among the steps of its analysis and by its id', async () => {
    const { recorder, reader } = setup()
    await recorder.recordSpan(modelSpan('s1', { analysisId: 'a1', images: true }))

    const detail = await reader.analysis('a1')

    expect(detail?.spans.map((span) => [span.id, span.images])).toEqual([['s1', true]])
    expect((await reader.span('s1'))?.images).toBe(true)
  })

  it('reads a file recorded before the pictures side table existed, answering unknown pictures and adding no column', async () => {
    const { dir } = setup()
    const path = join(dir, 'earlier.duckdb')
    const earlier = await DuckDBInstance.create(path)
    const connection = await earlier.connect()
    await connection.run(`CREATE TABLE span (
      id VARCHAR, analysis_id VARCHAR, chunk_id VARCHAR, part INTEGER, document_key VARCHAR, step VARCHAR,
      kind VARCHAR, started_at TIMESTAMPTZ, ended_at TIMESTAMPTZ, first_token_at TIMESTAMPTZ, provider VARCHAR,
      model VARCHAR, fast_tier BOOLEAN, prompt_version VARCHAR, response_id VARCHAR, stop_reason VARCHAR,
      error VARCHAR, input_tokens INTEGER, output_tokens INTEGER, cache_read_tokens INTEGER, cache_write_tokens INTEGER,
      reasoning_tokens INTEGER, cost DOUBLE, input_cost DOUBLE, output_cost DOUBLE, cache_read_cost DOUBLE,
      cache_write_cost DOUBLE, system VARCHAR, input VARCHAR, output VARCHAR)`)
    await connection.run(`CREATE TABLE suggestion (
      id VARCHAR PRIMARY KEY, analysis_id VARCHAR, chunk_id VARCHAR, part INTEGER, position INTEGER,
      category VARCHAR, severity VARCHAR, "case" VARCHAR, origin VARCHAR, body VARCHAR)`)
    await connection.run(`CREATE TABLE decision (
      id VARCHAR PRIMARY KEY, suggestion_id VARCHAR, action VARCHAR, has_comment BOOLEAN, created_at TIMESTAMPTZ)`)
    await connection.run(`INSERT INTO span (id, analysis_id, step, kind, started_at, ended_at, system, input, output)
      VALUES ('old', 'a1', 'profile-update', 'model', CAST('2026-12-10T10:00:00.000Z' AS TIMESTAMPTZ),
        CAST('2026-12-10T10:00:04.000Z' AS TIMESTAMPTZ), 'Eres el agente.', '<perfil>Perfil</perfil>',
        '{"profileMarkdown":"# Nuevo","changeSummary":"Añadido."}')`)
    connection.closeSync()
    earlier.closeSync()
    const file = createDuckDbFile({ path })
    const reader = createDuckDbReader({ path, file })

    const step = await reader.span('old')
    const detail = await reader.analysis('a1')
    await file.close()

    expect(step).toMatchObject({
      id: 'old',
      analysisId: 'a1',
      step: 'profile-update',
      system: 'Eres el agente.',
      input: '<perfil>Perfil</perfil>',
      images: null
    })
    expect(detail?.spans.map((span) => [span.id, span.images])).toEqual([['old', null]])
  })
})
