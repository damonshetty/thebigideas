import { expect, test } from '@playwright/test'
import { expectNoSeriousOrCritical, readRun } from './helpers'

test('portfolio mode has no submit page and no submit link', async ({ page }) => {
  const response = await page.goto('/submit')
  expect(response?.status(), 'portfolio /submit').toBe(404)
  await expect(page.getByRole('heading', { name: 'We could not find that page' })).toBeVisible()
  await expect(page.locator('#title')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Submit for moderation' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Submit an idea' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0)
  await expectNoSeriousOrCritical(page, 'submit portfolio')
})

test('portfolio mode hides the suggest form', async ({ page }) => {
  const run = readRun()
  await page.goto(run.suggestPath)
  await expect(page.getByRole('heading', { name: 'Suggesting corrections is turned off' })).toBeVisible()
  await expect(page.locator('#note')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Send suggestion' })).toHaveCount(0)
  await expectNoSeriousOrCritical(page, 'suggest portfolio')
})
