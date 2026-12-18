// One person's whole visit, in a real phone-sized browser: fill in every
// question, watch the baby react, send, read the thank-you in both languages,
// then check the parents see it all on the private page.
import { test, expect, type Page } from '@playwright/test'
import { loadEnv } from 'vite'
import { cleanUp, loggedIn, uniqueSender } from '../db/helpers'

const env = loadEnv('development', process.cwd(), 'VITE_')

test.afterAll(cleanUp)

const question = (page: Page, name: string) => page.getByRole('group', { name })
const tap = (page: Page, name: string, answer: string | number) => {
  const buttons = question(page, name).getByRole('button')
  return (typeof answer === 'number' ? buttons.nth(answer) : buttons.filter({ hasText: answer }).first()).click()
}

test('a family member fills in everything, and the parents see it', async ({ page, browser }) => {
  const sender = uniqueSender('E2E Asha')
  const counter = page.locator('.game-count')

  await page.goto('/')
  await expect(counter).toHaveText('Zzz... 0 of 9')

  // Kannada first; the switch shows English and back.
  const babyIntro = page.locator('.chat .bubble p').nth(1)
  await expect(babyIntro).toContainText('ಹೆಸ್ರು ಇಡೋ ಕೆಲಸ')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(babyIntro).toContainText('Naming me is your job')
  await page.getByRole('button', { name: 'ಕನ್ನಡ' }).click()

  // Who they are.
  await page.locator('#sender').fill(sender)
  await tap(page, 'What will the baby call you?', 'Ajji')
  await expect(page.locator('.baby-hello')).toHaveText('ಹಾಯ್ ಅಜ್ಜಿ!')

  // Names, one typed in Kannada.
  await page.locator('#boy-0').fill('Aarav')
  await page.locator('#girl-0').fill('ದಿಯಾ')
  await page.locator('#meaning').fill('Peaceful')

  // The game: the baby wakes on the first guess and answers each one.
  await tap(page, 'Boy or girl?', 'Girl')
  await expect(counter).toHaveText('One eye open. 1 of 9')
  await expect(question(page, 'Boy or girl?')).toContainText('ಹುಡುಗಿ ಅಂತೀರಿ? ಇರಬಹುದು')
  await tap(page, "Baby's first word?", 'Amma')
  await tap(page, 'Baby looks like?', 1)
  await expect(question(page, 'Baby looks like?')).toContainText('ಅಪ್ಪನ್ಹಂಗ ಕಾಣ್ತೀನಿ?')
  await tap(page, 'Stricter parent?', 0)
  await tap(page, 'Spoils the baby more?', 1)
  await expect(counter).toHaveText("Now I'm smiling! 5 of 9")
  await tap(page, 'Born in the day or night?', 'Night')
  await tap(page, 'Hair at birth?', 'Hardly any')
  await tap(page, "Baby's weight in kg?", 'Over 3.5')
  await expect(page.getByText('ಭಾರ? ಎಲ್ಲಾ ಅಮ್ಮ ತುಪ್ಪ ತಿಂದದ್ದರ ಫಲ!')).toBeVisible()
  await page.locator('#birth-date').fill('2027-03-05')
  await expect(page.getByText('ತಡ? ಮದುವಿಗೆ ಹೋದಂಗ, ತಡ ಮಾಡೇ ಬರತೀನಿ!')).toBeVisible()
  await expect(counter).toHaveText('All 9! Nice one.')

  await tap(page, 'When you meet the baby, you will...', 'Tell a story')
  await expect(page.getByText('ಕಥಿ! ಸೌಂಡ್ ಎಫೆಕ್ಟ್ ಸಹಿತ ಹೇಳ್ರಿ ಮತ್ತ!')).toBeVisible()
  // The baby's replies follow the switch too.
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByText('A story! With sound effects, please.')).toBeVisible()
  await expect(question(page, 'Boy or girl?')).toContainText("A girl? Maybe... You'll find out when I arrive!")
  await page.getByRole('button', { name: 'ಕನ್ನಡ' }).click()
  await page.locator('#advice').fill('Sleep when the baby sleeps')

  // Send, then the thank-you, in Kannada and then English.
  await page.getByRole('button', { name: 'Send my ideas' }).click()
  const heading = page.locator('.kn-heading')
  await expect(heading).toHaveText('ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ, ಅಜ್ಜಿ!')
  // The card heading follows the switch; the baby has a line about them.
  await expect(page.locator('.prediction-title')).toHaveText('ಅಜ್ಜಿ ಏನಂತಾರ?')
  await expect(page.locator('.prediction-quote')).toHaveText("Ajji thinks I'm a night owl.")
  await expect(page.locator('.prediction-tags')).toContainText('Team Girl · Night Owl')
  await expect(page.locator('.prediction')).toContainText('My promise to the baby')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(heading).toHaveText('Thank you, Ajji!')
  await expect(page.locator('.prediction-title')).toHaveText("Ajji's predictions")
  await expect(page.getByText("Shakespeare asked what's in a name.")).toBeVisible()

  // The parents log in and find the entry with everything on it.
  const email = `e2e-${Date.now()}@local.test`
  await loggedIn(email, true)
  const admin = await browser.newPage()
  await admin.goto(env.VITE_ADMIN_PATH || '/')
  await admin.locator('#email').fill(email)
  await admin.locator('#password').fill('test-password-123')
  await admin.getByRole('button', { name: 'Log in' }).click()
  const card = admin.locator('article.entry').filter({ hasText: sender })
  // Each detail is a label and a value; the colon between them is drawn by styling.
  const detail = (label: string) => card.locator('.detail').filter({ hasText: label })
  await expect(detail('Baby calls them')).toContainText('Ajji')
  await expect(detail('Promise')).toContainText('tell you a story')
  await expect(card).toContainText('ದಿಯಾ')
  await expect(card).toContainText('Sleep when the baby sleeps')
})
