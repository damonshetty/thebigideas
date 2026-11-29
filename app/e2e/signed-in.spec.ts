import { expect, test } from '@playwright/test'
import { expectNoSeriousOrCritical, readRun, signIn, tabUntil } from './helpers'

test.describe.configure({ mode: 'serial' })

test('a member can sign in from the keyboard', async ({ page }) => {
  await signIn(page, 'member')
  await expect(page.getByRole('link', { name: 'Moderation' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Submit an idea' })).toBeVisible()
})

test('a moderator can sign in from the keyboard', async ({ page }) => {
  await signIn(page, 'moderator')
  await expect(page.getByRole('link', { name: 'Moderation' })).toBeVisible()
})

test('the member submit form has no serious or critical accessibility violations', async ({ page }) => {
  await signIn(page, 'member')
  await page.goto('/submit')
  await expect(page.getByRole('heading', { name: 'Submit a new idea' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Submit for moderation' })).toBeEnabled()
  await expectNoSeriousOrCritical(page, 'submit signed in')
})

test('the suggest page has no serious or critical accessibility violations', async ({ page }) => {
  const run = readRun()
  await signIn(page, 'member')
  await page.goto(run.suggestPath)
  await expect(page.getByRole('heading', { name: 'Suggest a source or correction' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send suggestion' })).toBeEnabled()
  await expectNoSeriousOrCritical(page, 'suggest signed in')
})

test('a member can complete the submit form with the keyboard only', async ({ page }) => {
  const run = readRun()
  await signIn(page, 'member')
  await page.goto('/submit')
  await tabUntil(page, '#title')
  await page.keyboard.type(run.submissionTitle)
  await expect(page.getByText('Check prior art (patent searches)')).toBeVisible()
  // The form can show more than one note. Wait for the similar-ideas note, not every note.
  await expect(page.getByRole('status').filter({ hasText: /No similar ideas found|Similar ideas already listed|very close to an idea/ })).toBeVisible()
  await tabUntil(page, '#description')
  await page.keyboard.type('A keyboard-only sample that solves the problem of sending a form without a mouse. It is not a real idea and it asks for nothing confidential.')
  await expect(page.getByText('You may want to add')).toHaveCount(0)
  await tabUntil(page, '#category')
  await tabUntil(page, '#link')
  for (let n = 0; n < 4; n++) {
    await tabUntil(page, 'input[type="checkbox"]:not(:checked)')
    await page.keyboard.press('Space')
  }
  await tabUntil(page, 'form.stack button.btn:not(.ghost)')
  const label = await page.evaluate(() => document.activeElement?.textContent || '')
  expect(label).toContain('Submit for moderation')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status').filter({ hasText: 'waiting for a moderator' })).toBeVisible()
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
  await expect(page.getByText(run.submissionTitle)).toBeVisible()
  await expect(page.getByText(run.suggestionNote)).toBeVisible()
  await expectNoSeriousOrCritical(page, 'moderation signed in')
})
