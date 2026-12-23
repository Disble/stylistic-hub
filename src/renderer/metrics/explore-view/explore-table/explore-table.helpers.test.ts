import { describe, expect, it } from 'vitest'
import { columnsOf } from './explore-table.helpers'

describe('columnsOf', () => {
  it('writes each column from its key, title, width and flags, in order', () => {
    expect(
      columnsOf([
        ['name', 'Name', '30%'],
        ['cost', 'Cost', '9%', 'right', 'hidden']
      ])
    ).toEqual([
      { key: 'name', label: 'Name', width: '30%', flags: [] },
      { key: 'cost', label: 'Cost', width: '9%', flags: ['right', 'hidden'] }
    ])
  })
})
