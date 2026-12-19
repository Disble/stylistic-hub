import { chromium, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'
import { CONTROLS, FIELD_ROLES, IGNORED_CONSOLE, POPUPS, PROBE_POINTS, SURFACES } from './review.constants'

/** A visible control, marked in the page with `data-ui-review=<key>` so a locator can click it. */
export interface Control {
  key: string
  label: string
  popup: boolean
  field: boolean
}

/** Lists the visible controls of open popups, then of the screen, with keys that stay the same across renders. */
export function scanControls(page: Page, parent: string): Promise<{ list: Control[]; popupOpen: boolean }> {
  return page.evaluate(
    ({ CONTROLS, POPUPS, FIELD_ROLES, parent }) => {
      const visible = (el: Element) => {
        const r = el.getBoundingClientRect()
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
      }
      const label = (el: Element) =>
        (
          el.getAttribute('aria-label') ||
          (el as HTMLElement).innerText ||
          el.getAttribute('placeholder') ||
          el.tagName
        )
          .trim()
          .replace(/\s+/g, ' ')
          .slice(0, 60)
      // A chart's own listbox (its bars, an SVG group) is the screen's content, not a popup over it.
      const popups = [...document.querySelectorAll(POPUPS)].filter(visible).filter((p) => !p.closest('svg'))
      const scopes: [Element, string][] = [
        ...popups.map((p) => [p, `${parent}>`] as [Element, string]),
        ...[...document.querySelectorAll('main')].map((m) => [m, ''] as [Element, string])
      ]
      const seen = new Map<string, number>()
      const list: Control[] = []
      for (const [scope, prefix] of scopes) {
        scope.querySelectorAll(CONTROLS).forEach((el) => {
          if (!visible(el) || el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true')
            return
          // The marks of a chart (a line's points are options) sit under the chart's own hover layer: they are read by
          // hovering, which the hover step below does, and no person clicks them.
          if (el.closest('svg')) return
          const role = el.getAttribute('role')
          const base = `${prefix}${role ?? el.tagName.toLowerCase()}|${label(el)}`
          const n = seen.get(base) ?? 0
          seen.set(base, n + 1)
          const key = `${base}#${n}`
          el.setAttribute('data-ui-review', key)
          list.push({ key, label: label(el), popup: prefix !== '', field: FIELD_ROLES.includes(role ?? '') })
        })
      }
      return { list, popupOpen: popups.length > 0 }
    },
    { CONTROLS, POPUPS, FIELD_ROLES, parent }
  )
}

/** Describes every probe point whose topmost element is neither the app nor a popup surface: a layer covers the app. */
export function coveredAt(page: Page): Promise<string[]> {
  return page.evaluate(
    ({ POPUPS, SURFACES, PROBE_POINTS }) => {
      const bad: string[] = []
      for (const [fx, fy] of PROBE_POINTS) {
        const x = Math.round(innerWidth * fx)
        const y = Math.round(innerHeight * fy)
        const hit = document.elementFromPoint(x, y)
        const app = document.getElementById('root')!
        // A modal dialog's backdrop covers the app on purpose.
        const modal = hit?.closest('.fui-DialogSurface__backdrop')
        if (hit && !app.contains(hit) && !hit.closest(POPUPS) && !hit.closest(SURFACES) && !modal)
          bad.push(
            `(${x},${y}) hits <${hit.tagName.toLowerCase()} class="${String(hit.className).slice(0, 60)}">, outside the app`
          )
      }
      return bad
    },
    { POPUPS, SURFACES, PROBE_POINTS }
  )
}

/**
 * Describes every open popup surface that is broken: outside the Fluent theme (it would show bare serif text with no
 * box), with no background of its own, cut off by the window, or holding a scrollbar of its own.
 */
export function brokenPopups(page: Page): Promise<string[]> {
  return page.evaluate(
    ({ SURFACES }) => {
      const bad: string[] = []
      for (const el of document.querySelectorAll(SURFACES)) {
        const r = el.getBoundingClientRect()
        if (r.width === 0 || r.height === 0 || getComputedStyle(el).visibility === 'hidden') continue
        const name = `<${el.tagName.toLowerCase()} class="${String(el.className).split(' ')[0]}">`
        const style = getComputedStyle(el)
        if (!el.closest('.fui-FluentProvider')) bad.push(`${name} is outside the Fluent theme`)
        if (/times/i.test(style.fontFamily))
          bad.push(`${name} is set in ${style.fontFamily}, the browser default`)
        if (/rgba\(0, 0, 0, 0\)|transparent/.test(style.backgroundColor))
          bad.push(`${name} has no background of its own`)
        if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight)
          bad.push(`${name} is cut off by the window`)
        // A popup rendered inside the screen is cut by any box around it that hides what overflows.
        for (let box = el.parentElement; box; box = box.parentElement) {
          const clip = getComputedStyle(box)
          if (clip.overflowX === 'visible' && clip.overflowY === 'visible') continue
          const b = box.getBoundingClientRect()
          if (r.left < b.left - 1 || r.top < b.top - 1 || r.right > b.right + 1 || r.bottom > b.bottom + 1) {
            bad.push(
              `${name} is cut off by <${box.tagName.toLowerCase()} class="${String(box.className).split(' ')[0]}">`
            )
            break
          }
        }
        // A list of options may scroll; any other popup must fit its content, scrolling or spilling out of its box.
        const taller = el.scrollHeight > el.clientHeight + 1
        if (taller && /auto|scroll/.test(style.overflowY) && !el.matches('.fui-Listbox'))
          bad.push(`${name} holds a scrollbar of its own`)
        if (taller && /visible/.test(style.overflowY))
          bad.push(`${name} is shorter than its content, which spills out`)
      }
      return bad
    },
    { SURFACES }
  )
}

/** The length of the screen's text, or -1 when there is no `main` at all. */
export function mainTextLength(page: Page): Promise<number> {
  return page.evaluate(() => document.querySelector('main')?.innerText.trim().length ?? -1)
}

/** A file-name-safe version of a control's label. */
export function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
}

/** Runs one review and sets the exit code: 0 for PASS, 1 for FAIL. */
export async function runReview(): Promise<void> {
  const { values } = parseArgs({
    options: {
      out: { type: 'string' },
      query: { type: 'string', default: 'tab=Workflow' },
      viewport: { type: 'string', default: '1440x900' },
      url: { type: 'string', default: 'http://localhost:5199/' },
      'max-clicks': { type: 'string', default: '80' }
    }
  })
  if (!values.out) throw new Error('Pass --out <folder> (inside the system temp folder) for the screenshots.')
  // Screenshots go under the system temp folder only, so a mistyped path cannot write anywhere else.
  const out = resolve(values.out)
  if (!out.startsWith(resolve(tmpdir()) + sep))
    throw new Error(`--out must be inside ${tmpdir()}, got ${out}.`)
  const [width, height] = (values.viewport as string).split('x').map(Number) as [number, number]
  mkdirSync(out, { recursive: true })

  const browser = await chromium.launch({ channel: 'msedge' })
  const page = await browser.newPage({ viewport: { width, height } })
  const problems: string[] = []
  const raised: string[] = []
  page.on('pageerror', (e) => raised.push(`exception: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error' && !IGNORED_CONSOLE.test(m.text()))
      raised.push(`console error: ${m.text().slice(0, 300)}`)
  })
  const selectedTab = () => page.locator('[role=tab][aria-selected=true]').first().innerText()

  let step = 0
  const check = async (name: string): Promise<void> => {
    await page.waitForTimeout(450)
    const found = [
      ...(await coveredAt(page)).map((c) => `covering layer: ${c}`),
      ...(await brokenPopups(page)).map((p) => `broken popup: ${p}`),
      ...raised.splice(0)
    ]
    if ((await mainTextLength(page)) <= 0) found.push('the screen content disappeared')
    for (const f of found) problems.push(`after "${name}": ${f}`)
    await page.screenshot({ path: join(out, `${String(step++).padStart(2, '0')}-${slug(name)}.png`) })
  }

  await page.goto(`${values.url}?${values.query}`)
  await page.waitForSelector('main')
  const home = await selectedTab()
  await check('initial')

  // A chart's tooltip shows only under a pointer: hover the middle of a bar and look at what opens.
  const bars = page.locator('svg rect[fill]')
  if ((await bars.count()) > 0) {
    const bar = bars.nth(Math.floor((await bars.count()) / 3))
    // A screen longer than the window has the bar below it: the pointer needs the bar in view.
    await bar.scrollIntoViewIfNeeded()
    const box = await bar.boundingBox()
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.waitForTimeout(500)
      if ((await page.locator('.fui-cart__calloutContainer .fui-PopoverSurface').count()) === 0)
        problems.push('hovering a bar of the chart opened no tooltip')
      await check('hover on a bar')
      await page.mouse.move(2, 2)
    }
  }

  const visited = new Set<string>()
  let parent = ''
  let consecutiveFailures = 0
  for (let clicks = 0; clicks < Number(values['max-clicks']); clicks++) {
    const { list, popupOpen } = await scanControls(page, parent)
    // Popup items first, then fields, then buttons: a button such as "Done" can close the panel that holds the fields.
    const todo = list.filter((c) => !visited.has(c.key))
    const next = todo.find((c) => c.popup) ?? todo.find((c) => c.field) ?? todo[0]
    if (!next) {
      if (!popupOpen) break
      await page.keyboard.press('Escape')
      await page.waitForTimeout(200)
      if ((await scanControls(page, parent)).popupOpen) {
        problems.push('a popup stayed open after Escape')
        break
      }
      continue
    }
    visited.add(next.key)
    if (!next.popup) parent = next.key
    const before = problems.length
    try {
      await page.locator(`[data-ui-review="${next.key}"]`).click({ timeout: 2500 })
    } catch (e) {
      problems.push(
        `click on "${next.label}" failed (something covers it or it is gone): ${(e as Error).message.split('\n')[0]}`
      )
    }
    await check(next.label)
    // A control may send the user to another screen; return to the screen under review with the real tab.
    if ((await selectedTab()) !== home) await page.locator('[role=tab]', { hasText: home }).click()
    consecutiveFailures = problems.length > before ? consecutiveFailures + 1 : 0
    if (consecutiveFailures >= 3) {
      problems.push('stopped after three failing clicks in a row')
      break
    }
  }

  await browser.close()
  console.log(`${visited.size} controls clicked, ${step} screenshots in ${out}`)
  if (problems.length > 0) {
    console.log(`FAIL\n${problems.map((p) => `- ${p}`).join('\n')}`)
    process.exitCode = 1
    return
  }
  console.log('PASS')
}
