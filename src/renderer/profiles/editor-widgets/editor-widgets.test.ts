// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { BulletWidget, PlaceholderWidget, TagWidget } from './editor-widgets'

describe('TagWidget', () => {
  it('draws its label, coloured by who made the change', () => {
    const tag = new TagWidget('Pi', 'pi').toDOM()

    expect(tag.textContent).toBe('Pi')
    expect(tag.className).toBe('cm-tag cm-tag-pi')
  })

  it('is the same tag only with the same label and tone', () => {
    const tag = new TagWidget('Pi', 'pi')

    expect(tag.eq(new TagWidget('Pi', 'pi'))).toBe(true)
    expect(tag.eq(new TagWidget('Pi', 'analysis'))).toBe(false)
    expect(tag.eq(new TagWidget('Other', 'pi'))).toBe(false)
  })
})

describe('BulletWidget', () => {
  it('draws a bullet and equals any other bullet', () => {
    expect(new BulletWidget().toDOM().textContent).toBe('•')
    expect(new BulletWidget().eq()).toBe(true)
  })
})

describe('PlaceholderWidget', () => {
  it('draws its hint, takes no events, and equals a hint with the same text', () => {
    const hint = new PlaceholderWidget('Type a rule')

    expect(hint.toDOM().textContent).toBe('Type a rule')
    expect(hint.ignoreEvent()).toBe(true)
    expect(hint.eq(new PlaceholderWidget('Type a rule'))).toBe(true)
    expect(hint.eq(new PlaceholderWidget('Other'))).toBe(false)
  })
})
