import type { DatabaseSync } from 'node:sqlite'
import { normalizeCorrectionInstructions } from '../../profile/preferences'

/**
 * The user's preferences in the single row of the `preferences` table. No port: only the HTTP
 * routes and the composition root use it, and their tests run on an in-memory database.
 */
export class SqlitePreferencesRepository {
  constructor(private readonly db: DatabaseSync) {}

  /** The saved instructions, or null when there are none. */
  getCorrectionInstructions(): string | null {
    const row = this.db.prepare('SELECT correction_instructions FROM preferences WHERE id = 1').get() as
      { correction_instructions: string | null } | undefined
    return row?.correction_instructions ?? null
  }

  /** Saves the instructions, or clears them with null or blank text, and returns what was stored. */
  setCorrectionInstructions(value: string | null): string | null {
    const stored = normalizeCorrectionInstructions(value)
    this.db
      .prepare(
        `INSERT INTO preferences (id, correction_instructions) VALUES (1, :value)
         ON CONFLICT (id) DO UPDATE SET correction_instructions = excluded.correction_instructions`
      )
      .run({ value: stored })
    return stored
  }

  /** Whether model calls ask for the provider's faster tier; off until the user switches it on, so also with no row yet. */
  getFastMode(): boolean {
    const row = this.db.prepare('SELECT fast_mode FROM preferences WHERE id = 1').get() as
      { fast_mode: number } | undefined
    return row?.fast_mode === 1
  }

  /** Saves the switch and returns what was stored. */
  setFastMode(enabled: boolean): boolean {
    this.db
      .prepare(
        `INSERT INTO preferences (id, fast_mode) VALUES (1, :value)
         ON CONFLICT (id) DO UPDATE SET fast_mode = excluded.fast_mode`
      )
      .run({ value: enabled ? 1 : 0 })
    return enabled
  }

  /** The developer switches of the Settings screen; both off until the user switches them on, so also with no row yet. */
  getDeveloperSwitches(): { metrics: boolean; experiments: boolean } {
    const row = this.db
      .prepare('SELECT developer_metrics, developer_experiments FROM preferences WHERE id = 1')
      .get() as { developer_metrics: number; developer_experiments: number } | undefined
    return { metrics: row?.developer_metrics === 1, experiments: row?.developer_experiments === 1 }
  }

  /** Saves the switches given, leaves the other as it was, and returns what is stored. */
  setDeveloperSwitches(change: { metrics?: boolean | undefined; experiments?: boolean | undefined }): {
    metrics: boolean
    experiments: boolean
  } {
    const current = this.getDeveloperSwitches()
    const next = {
      metrics: change.metrics ?? current.metrics,
      experiments: change.experiments ?? current.experiments
    }
    this.db
      .prepare(
        `INSERT INTO preferences (id, developer_metrics, developer_experiments) VALUES (1, :metrics, :experiments)
         ON CONFLICT (id) DO UPDATE SET developer_metrics = excluded.developer_metrics,
           developer_experiments = excluded.developer_experiments`
      )
      .run({ metrics: next.metrics ? 1 : 0, experiments: next.experiments ? 1 : 0 })
    return next
  }
}
