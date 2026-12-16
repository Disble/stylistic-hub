import type { DatabaseSync } from 'node:sqlite'
import { MODEL_OPTION_ID } from '../../pipeline/pipeline-catalog'

/**
 * The settings of the pipeline's steps in the `step_settings` table: one row per step and option, the
 * value as JSON. No port: only the HTTP routes and the composition root use it, and their tests run on
 * an in-memory database. It knows no step names, so a new step needs no change here.
 */
export class SqliteStepSettingsRepository {
  constructor(private readonly db: DatabaseSync) {}

  /**
   * Every saved value, by step and then option. A value that is not JSON (only a hand edit makes one) is
   * skipped, so the option keeps its default: a model call reads these, and one broken row must never stop it.
   */
  all(): Record<string, Record<string, unknown>> {
    const rows = this.db.prepare('SELECT step, option, value FROM step_settings').all() as {
      step: string
      option: string
      value: string
    }[]
    const settings: Record<string, Record<string, unknown>> = {}
    for (const { step, option, value } of rows) {
      let parsed: unknown
      try {
        parsed = JSON.parse(value)
      } catch {
        continue
      }
      ;(settings[step] ??= {})[option] = parsed
    }
    return settings
  }

  /** Saves the value of a step's option, replacing the one it had. */
  set(step: string, option: string, value: unknown): void {
    this.db
      .prepare(
        `INSERT INTO step_settings (step, option, value) VALUES (:step, :option, :value)
         ON CONFLICT (step, option) DO UPDATE SET value = excluded.value`
      )
      .run({ step, option, value: JSON.stringify(value) })
  }

  /** Forgets the value of a step's option, so it holds its default again. */
  delete(step: string, option: string): void {
    this.db.prepare('DELETE FROM step_settings WHERE step = :step AND option = :option').run({ step, option })
  }

  /** Forgets the model chosen for every step, so all of them follow the global model. */
  deleteModels(): void {
    this.db.prepare('DELETE FROM step_settings WHERE option = :option').run({ option: MODEL_OPTION_ID })
  }
}
