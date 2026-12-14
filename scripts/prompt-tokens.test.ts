import { describe, expect, it } from 'vitest'
import { measurePrompts, report } from './prompt-tokens'

describe('prompt tokens', () => {
  it('records the tokens of every prompt piece, so each change shows its growth', async () => {
    await expect(
      `${JSON.stringify(measurePrompts(), null, 2)}\n`,
      'A prompt changed: run `bun run prompt:tokens` to see the growth, then `bun run prompt:tokens:update`'
    ).toMatchFileSnapshot('./prompt-tokens/prompt-tokens.baseline.json')
  })

  it('reports how much each piece and the correction call grew', () => {
    const table = report(
      { 'correction.system': 1000, 'profile.system': 400 },
      { 'correction.system': 1300, 'profile.system': 400, 'norm.puntuacion-dialogo': 100 }
    )

    expect(table).toMatch(/correction\.system\s+1000\s+1300\s+\+30\.0%/)
    expect(table).toMatch(/profile\.system\s+400\s+400\s+\+0\.0%/)
    expect(table).toMatch(/norm\.puntuacion-dialogo\s+-\s+100\s+new/)
    expect(table).toMatch(/correction call, all norms\s+1000\s+1400\s+\+40\.0%/)
  })
})
