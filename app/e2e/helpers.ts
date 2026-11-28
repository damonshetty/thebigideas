import fs from 'node:fs'
import { expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { credentialsPath, type RunFile } from './run-file'

export function readRun(): RunFile {
  const file = credentialsPath()
  if (!fs.existsSync(file)) throw new Error('The throwaway accounts were not seeded. Run the signed-in checks from app/scripts/e2e-signed-in.sh.')
  return JSON.parse(fs.readFileSync(file, 'utf8')) as RunFile
}

async function focusedMatches(page: Page, selector: string) {
  return page.evaluate((sel) => !!document.activeElement && document.activeElement.matches(sel), selector)
}

/** Move with Tab only. Fails if the control is not in the tab order. */
export async function tabUntil(page: Page, selector: string, max = 50) {
  for (let i = 0; i <= max; i++) {
    if (await focusedMatches(page, selector)) return
    if (i === max) {
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null
        return `${el?.tagName ?? '?'}#${el?.id ?? ''}.${el?.className ?? ''} ${(el?.textContent || '').replace(/\s+/g, ' ').slice(0, 80)}`
      })
      throw new Error(`Keyboard did not reach ${selector}. Focus is on ${info}`)
    }
    await page.keyboard.press('Tab')
  }
}

export async function signIn(page: Page, who: 'member' | 'moderator') {
  const account = readRun()[who]
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await tabUntil(page, '#email')
  await page.keyboard.type(account.email)
  await tabUntil(page, '#password')
  await page.keyboard.type(account.password)
  await tabUntil(page, 'form.auth button.btn')
  await page.keyboard.press('Enter')
  await page.waitForURL((url) => url.pathname === '/')
  await expect(page.getByRole('link', { name: account.displayName })).toBeVisible()
}

type AxeNode = { target: string[]; failureSummary?: string }
type AxeViolation = { id: string; impact?: string | null; help: string; nodes: AxeNode[] }

export async function expectNoSeriousOrCritical(page: Page, name: string) {
  const results = await new AxeBuilder({ page }).analyze()
  const violations = (results.violations as AxeViolation[]).map((v) => ({
    name, url: page.url(), id: v.id, impact: v.impact, help: v.help,
    nodes: v.nodes.slice(0, 4).map((n) => ({ target: n.target.join(' '), failureSummary: n.failureSummary })),
  }))
  const dir = 'test-results'
  fs.mkdirSync(dir, { recursive: true })
  const file = `${dir}/axe-summary.json`
  const previous = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) as unknown[] : []
  fs.writeFileSync(file, JSON.stringify([...previous, ...violations], null, 2))
  const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  const detail = blocking.map((v) => `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.map((n) => n.target).join('; ')})`).join('\n')
  expect(blocking, detail || `${name} has a serious or critical accessibility violation`).toEqual([])
  return violations
}
