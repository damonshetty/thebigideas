import { expect, test } from '@playwright/test'
import { expectNoSeriousOrCritical, readRun, signIn, tabUntil } from './helpers'

test.describe.configure({ mode: 'serial' })

test('a member can sign in from the keyboard', async ({ page }) => {
  await signIn(page, 'member')
  await expect(page.getByRole('link', { name: 'Moderation' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Submit an idea' })).toHaveCount(0)
})

test('a moderator can sign in from the keyboard', async ({ page }) => {
  await signIn(page, 'moderator')
  await expect(page.getByRole('link', { name: 'Moderation' })).toBeVisible()
})

test('the submit page is gone', async ({ page }) => {
  await signIn(page, 'member')
  const response = await page.goto('/submit')
  expect(response?.status(), 'member /submit').toBe(404)
  await expect(page.getByRole('heading', { name: 'We could not find that page' })).toBeVisible()
  await expect(page.locator('#title')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Submit for moderation' })).toHaveCount(0)
})

test('the suggest page has no serious or critical accessibility violations', async ({ page }) => {
  const run = readRun()
  await signIn(page, 'member')
  await page.goto(run.suggestPath)
  await expect(page.getByRole('heading', { name: 'Suggest a source or correction' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send suggestion' })).toBeEnabled()
  await expectNoSeriousOrCritical(page, 'suggest signed in')
})

test('a member can send a suggestion with the keyboard only', async ({ page }) => {
  const run = readRun()
  await signIn(page, 'member')
  await page.goto(run.suggestPath)
  await tabUntil(page, '#sourceUrl')
  await page.keyboard.type('https://example.org/e2e-better-source')
  await tabUntil(page, '#note')
  await page.keyboard.type(run.suggestionNote)
  await tabUntil(page, 'form.stack button.btn')
  const label = await page.evaluate(() => document.activeElement?.textContent || '')
  expect(label).toContain('Send suggestion')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status').filter({ hasText: 'in the moderation queue' })).toBeVisible()
})

test('a signed-out visitor cannot see the moderation queue', async ({ page }) => {
  const response = await page.goto('/moderation')
  expect(response?.status(), 'signed-out /moderation').toBe(404)
  await expect(page).toHaveURL(/\/moderation$/)
  await expect(page.getByRole('heading', { name: 'Moderation queue' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'We could not find that page' })).toBeVisible()
})

test('a member cannot see the moderation queue', async ({ page }) => {
  await signIn(page, 'member')
  const response = await page.goto('/moderation')
  expect(response?.status(), 'member /moderation').toBe(404)
  await expect(page).toHaveURL(/\/moderation$/)
  await expect(page.getByRole('heading', { name: 'Moderation queue' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'We could not find that page' })).toBeVisible()
})

test('a moderator sees the queue, including what the member sent', async ({ page }) => {
  const run = readRun()
  await signIn(page, 'moderator')
  const response = await page.goto('/moderation')
  expect(response?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Moderation queue' })).toBeVisible()
  await expect(page.getByText(run.suggestionNote)).toBeVisible()
  await expectNoSeriousOrCritical(page, 'moderation signed in')
})
