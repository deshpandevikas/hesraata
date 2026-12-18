// Trying to break the public page: odd names, changing your mind, double taps,
// small phones, and the language choice carrying through.
import { test, expect, type Page } from '@playwright/test'
import { cleanUp, superuser, uniqueSender } from '../db/helpers'

test.afterAll(cleanUp)

const question = (page: Page, name: string) => page.getByRole('group', { name })
const tap = (page: Page, name: string, answer: string | number) => {
  const buttons = question(page, name).getByRole('button')
  return (typeof answer === 'number' ? buttons.nth(answer) : buttons.filter({ hasText: answer }).first()).click()
}
const saved = async (sender: string) =>
  (await superuser().from('submissions').select('*, names(*)').eq('sender_name', sender)).data ?? []

test('a name of only spaces is stopped by the form, not by a confusing error', async ({ page }) => {
  await page.goto('/')
  await page.locator('#sender').fill('   ')
  await page.locator('#boy-0').fill('Aarav')
  await page.locator('#girl-0').fill('Diya')
  expect(await page.locator('#sender').evaluate((i: HTMLInputElement) => i.validity.valid)).toBe(false)
  await page.getByRole('button', { name: 'Send my ideas' }).click()
  await expect(page.locator('.kn-heading')).toHaveCount(0)
  await expect(page.locator('.form-status')).not.toContainText('check your internet')
})

test('names with numbers or symbols are refused, in either script', async ({ page }) => {
  await page.goto('/')
  for (const bad of ['Aarav1', 'ದಿಯಾ2', 'Diya!', '<b>']) {
    await page.locator('#boy-0').fill(bad)
    expect(await page.locator('#boy-0').evaluate((i: HTMLInputElement) => i.validity.valid), bad).toBe(false)
  }
})

test('changing your mind: un-picking hides the hello and the promise reply, and the baby falls back asleep', async ({ page }) => {
  await page.goto('/')
  await tap(page, 'What will the baby call you?', 'Ajji')
  await tap(page, 'What will the baby call you?', 'Ajji')
  await expect(page.locator('.baby-hello')).toBeHidden()
  await tap(page, 'What will the baby call you?', 'Kaka')
  await expect(page.locator('.baby-hello')).toHaveText('ಹಾಯ್ ಕಾಕಾ!')

  await tap(page, 'When you meet the baby, you will...', 'Tell a story')
  await tap(page, 'When you meet the baby, you will...', 'Tell a story')
  // The promise is not a guess, so no "go on, guess" line under it.
  await expect(question(page, 'When you meet the baby, you will...').locator('.baby-says')).toBeHidden()

  await tap(page, 'Boy or girl?', 'Boy')
  await page.locator('#birth-date').fill('2027-03-01')
  await expect(page.getByText('ಸರಿಯಾದ ದಿನಕ್ಕ!')).toBeVisible()
  await page.locator('#birth-date').fill('')
  await tap(page, 'Boy or girl?', 'Boy')
  await expect(page.locator('.game-count')).toHaveText('Zzz... 0 of 9')
  await expect(page.getByText('ಸರಿಯಾದ ದಿನಕ್ಕ!')).toBeHidden()
})

test('English picked on the form carries to the thank-you; a double tap on Send saves once', async ({ page }) => {
  const sender = uniqueSender('E2E Edge')
  await page.goto('/')
  await page.getByRole('button', { name: 'English' }).click()
  await page.locator('#sender').fill(sender)
  await page.locator('#boy-0').fill('ಆರವ್')
  await page.locator('#girl-no-idea').check()
  await page.getByRole('button', { name: 'Send my ideas' }).dblclick()
  await expect(page.locator('.kn-heading')).toHaveText(`Thank you, ${sender.split(' ')[0]}!`)
  await expect(page.locator('.prediction-title')).toHaveText(`${sender.split(' ')[0]}'s ideas`)
  expect(await saved(sender)).toHaveLength(1)
})

test('a 30-character Kannada name saves; the box stops at 30', async ({ page }) => {
  const sender = uniqueSender('E2E Long')
  await page.goto('/')
  const name = 'ಶ್ರೀನಿವಾಸಮೂರ್ತಿಪ್ರಸಾದರಾವ್ಕುಲಕರ್ಣಿ'
  await page.locator('#sender').fill(sender)
  await page.locator('#boy-0').fill(name)
  const typed = await page.locator('#boy-0').inputValue()
  expect([...typed].length).toBeLessThanOrEqual(30)
  await page.locator('#girl-no-idea').check()
  await page.getByRole('button', { name: 'Send my ideas' }).click()
  await expect(page.locator('.kn-heading')).toBeVisible()
  expect((await saved(sender))[0].names[0].name).toBe(typed)
})

test('on a small 320 px phone nothing spills sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  await tap(page, 'What will the baby call you?', 'Muttajji')
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width).toBeLessThanOrEqual(320)
})

test('weight is three ranges: picking one counts and the baby replies, un-picking takes it back', async ({ page }) => {
  await page.goto('/')
  await tap(page, "Baby's weight in kg?", 'Under 2.8')
  await expect(page.locator('.game-count')).toHaveText('One eye open. 1 of 9')
  await expect(question(page, "Baby's weight in kg?")).toContainText('ಸಣ್ಣ ಇದ್ದೀನಿ ಅಂತ ಹಗುರ ತಿಳ್ಕೋಬ್ಯಾಡ್ರಿ')
  await tap(page, "Baby's weight in kg?", 'Over 3.5')
  await expect(question(page, "Baby's weight in kg?")).toContainText('ಭಾರ? ಎಲ್ಲಾ ಅಮ್ಮ ತುಪ್ಪ ತಿಂದದ್ದರ ಫಲ!')
  await tap(page, "Baby's weight in kg?", 'Over 3.5')
  await expect(page.locator('.game-count')).toHaveText('Zzz... 0 of 9')
})
