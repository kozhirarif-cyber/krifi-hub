import { expect, test } from '@playwright/test'

// End-to-end journeys. Needs the dev server with a seeded database.
// First run: npx playwright install chromium

test('home page loads in English and Kurdish (right to left)', async ({ page }) => {
  await page.goto('/en')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Ferrara')
  await page.goto('/ckb')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
})

test('a visitor can order with cash on delivery', async ({ page }) => {
  await page.goto('/en/coffee/super-bar-selected')
  await page.getByRole('button', { name: 'Add to cart' }).first().click()
  await expect(page.getByRole('link', { name: /cart/i }).first()).toContainText('1')
  await page.goto('/en/cart')
  await page.getByLabel('Full name').fill('E2E Test')
  await page.getByLabel('Phone or WhatsApp').fill('0750 000 0000')
  await page.getByText('Sulaymaniyah').first().click()
  await page.getByLabel('Area').fill('Salim Street')
  await page.getByLabel('Address and directions').fill('E2E test address')
  await page.getByRole('button', { name: /Place order/ }).click()
  await expect(page).toHaveURL(/\/en\/order\/KR-/)
})

test('a café can send a tasting request', async ({ page }) => {
  await page.goto('/en/business')
  await page.getByLabel('Business name').fill('E2E Café')
  await page.getByLabel('Your name').fill('E2E Owner')
  await page.getByLabel('Phone or WhatsApp').fill('0750 111 2222')
  await page.getByRole('button', { name: 'Send enquiry' }).click()
  await expect(page.getByText('Thank you. Your enquiry is with our team.')).toBeVisible()
})
