// The final round in a real browser: a half-filled form survives a reload,
// the baby tries on names, coming back shows your card, the closed page, and
// the birth announcement.
import { test, expect, type Page } from '@playwright/test'
import { cleanUp, uniqueSender } from '../db/helpers'

test.afterAll(cleanUp)

const question = (page: Page, name: string) => page.getByRole('group', { name })
const tap = (page: Page, name: string, answer: string) =>
  question(page, name).getByRole('button').filter({ hasText: answer }).first().click()
const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key)

test('a half-filled form comes back after a reload, then goes once sent; coming back shows the card', async ({ page }) => {
  const sender = uniqueSender('E2E Draft')
  const counter = page.locator('.game-count')
  await page.goto('/')
  await page.getByRole('button', { name: 'English' }).click()
  await page.locator('#sender').fill(sender)
  await tap(page, 'What will the baby call you?', 'Kaka')
  await page.locator('#boy-0').fill('Aarav')
  await page.locator('#boy-0').blur()
  await tap(page, 'Boy or girl?', 'Boy')
  await tap(page, 'Hair at birth?', 'Lots of hair')
  await expect(counter).toHaveText('One eye open. 2 of 9')
  // The copy is saved half a second after the last change.
  await expect.poll(() => stored(page, 'hesraata-draft')).toContain('Kaka'.toLowerCase())

  await page.reload()
  await expect(page.locator('#sender')).toHaveValue(sender)
  await expect(page.locator('#boy-0')).toHaveValue('Aarav')
  await expect(page.locator('.kept-draft')).toContainText('We kept what you typed last time.')
  await expect(page.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')
  await expect(counter).toHaveText('One eye open. 2 of 9')
  await expect(page.locator('.baby-hello')).toHaveText('Hi, Kaka!')
  await expect(question(page, 'Hair at birth?')).toContainText('Lots of hair? Time to get the coconut oil ready!')
  await expect(question(page, 'Hair at birth?').getByRole('button', { name: 'Lots of hair' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.name-reaction').first()).toHaveText("Aarav... Does anyone in our family have that name? I don't know anyone yet!")

  // Finish and send: the draft goes, and what was sent is kept.
  // Both name sides say plainly that they can be skipped.
  await expect(page.getByText('No name to suggest')).toHaveCount(2)
  await page.locator('#girl-no-idea').check()
  await page.getByRole('button', { name: 'Send my ideas' }).click()
  await expect(page.locator('.kn-heading')).toHaveText('Thank you, Kaka!')
  expect(await stored(page, 'hesraata-draft')).toBeNull()
  expect(await stored(page, 'hesraata-sent')).toContain(sender)
  // The button for someone else is there right away, not only on coming back
  // (in English here, as they switched to English).
  await expect(page.getByRole('button', { name: 'Send more name ideas' })).toBeVisible()

  // Coming back: short. The baby says it was sent and the button is on the
  // first screen, without scrolling; the card follows. In Kannada again.
  await page.reload()
  await expect(page.getByText('ನೀವು ಆಗಲೇ ಕಳಿಸೀರಿ, ಥ್ಯಾಂಕ್ಸ್!')).toBeInViewport()
  const nextPerson = page.getByRole('button', { name: 'ಇನ್ನೂ ಹೆಸರು ಹೊಳದಾವ? ಕಳಿಸ್ರಿ!' })
  await expect(nextPerson).toBeInViewport()
  await expect(page.locator('.prediction-title')).toHaveText('ಕಾಕಾ ಏನಂತಾರ?')
  await expect(page.locator('.petals')).toHaveCount(0)
  await expect(page.locator('.thanks-note')).toHaveCount(0)
  await nextPerson.click()
  await expect(page.locator('#sender')).toHaveValue('')
  await expect(counter).toHaveText('Zzz... 0 of 9')
})

test('a half-filled form from someone else on the phone can be cleared with Start fresh', async ({ page }) => {
  await page.goto('/')
  await page.locator('#sender').fill('Someone Else')
  await page.locator('#boy-0').fill('Kiran')
  await expect.poll(() => stored(page, 'hesraata-draft')).toContain('Kiran')
  await page.reload()
  await expect(page.locator('.kept-draft')).toContainText('ನೀವು ಹೋದಸಲ ಬರದದ್ದು ಇಟ್ಟೇವಿ.')
  await page.getByRole('button', { name: 'ಹೊಸದಾಗಿ ಶುರು ಮಾಡ್ರಿ' }).click()
  await expect(page.locator('#sender')).toHaveValue('')
  await expect(page.locator('#boy-0')).toHaveValue('')
  await expect(page.locator('.kept-draft')).toHaveCount(0)
  expect(await stored(page, 'hesraata-draft')).toBeNull()
  // A fresh visit has no such line.
  await page.reload()
  await expect(page.locator('.kept-draft')).toHaveCount(0)
})

test('the baby tries on each typed name, in both scripts, and ignores names with symbols', async ({ page }) => {
  await page.goto('/')
  // An untouched box has no gap under it.
  const boyRoom = page.locator('.name-side').first().locator('.name-reaction-box')
  expect((await boyRoom.boundingBox())?.height ?? 0).toBeLessThan(2)
  const boyLine = page.locator('.name-side').first().locator('.name-reaction')
  const girlLine = page.locator('.name-side').nth(1).locator('.name-reaction')
  // A pause mid-name says nothing: only leaving the box does.
  await page.locator('#boy-0').pressSequentially('Aa')
  await page.waitForTimeout(1500)
  await expect(boyLine).toBeHidden()
  await page.locator('#boy-0').pressSequentially('rav')
  await page.locator('#boy-0').blur()
  await expect(boyLine).toHaveText('Aarav... ನಮ್ಮ ಮನ್ಯಾಗ ಯಾರದರ ಈ ಹೆಸರ ಅದ ಏನು? ನನಗ ಇನ್ನೂ ಯಾರೂ ಗೊತ್ತಿಲ್ಲ!')
  // Typing again hides it until they leave the box.
  await page.locator('#boy-0').focus()
  await page.keyboard.press('End')
  await page.keyboard.type('i')
  await expect(boyLine).toBeHidden()
  await page.locator('#boy-0').blur()
  await expect(boyLine).toHaveText('Aaravi... ನಮ್ಮ ಮನ್ಯಾಗ ಯಾರದರ ಈ ಹೆಸರ ಅದ ಏನು? ನನಗ ಇನ್ನೂ ಯಾರೂ ಗೊತ್ತಿಲ್ಲ!')
  await page.locator('#girl-0').fill('ದಿಯಾ')
  await page.locator('#girl-0').blur()
  await expect(girlLine).toHaveText('ದಿಯಾ... ನಮ್ಮ ಮನ್ಯಾಗ ಯಾರದರ ಈ ಹೆಸರ ಅದ ಏನು? ನನಗ ಇನ್ನೂ ಯಾರೂ ಗೊತ್ತಿಲ್ಲ!')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(girlLine).toHaveText("ದಿಯಾ... Does anyone in our family have that name? I don't know anyone yet!")

  // The second box gets its own line.
  await page.locator('.name-side').first().getByRole('button', { name: '+ add another' }).click()
  await page.locator('#boy-1').fill('Ved')
  await page.locator('#boy-1').blur()
  await expect(boyLine).toHaveText("Ved... How is that spelled? I can't read yet!")

  // A name with symbols, an empty box or "no idea" shows nothing, and the box
  // below stays put as the line comes and goes.
  const below = await page.locator('#girl-0').boundingBox()
  await page.locator('#boy-1').fill('R2D2')
  await page.locator('#boy-1').blur()
  await expect(boyLine).toBeHidden()
  expect((await page.locator('#girl-0').boundingBox())?.y).toBe(below?.y)
  await page.locator('#boy-1').fill('Ved')
  await page.locator('#boy-1').blur()
  await expect(boyLine).toBeVisible()
  await page.locator('#boy-no-idea').check()
  await expect(boyLine).toBeHidden()
})

test('after the deadline: the baby says it is nearly here, in either language, and any draft is dropped', async ({ page }) => {
  await page.goto('/')
  await page.locator('#sender').fill('Half done')
  await expect.poll(() => stored(page, 'hesraata-draft')).not.toBeNull()
  await page.clock.setFixedTime(new Date('2027-01-20T12:00:00Z'))
  await page.reload()
  await expect(page.getByText('ತಡ ಆತು, ನಾ ಬರೋ ಹೊತ್ತಾತು! ಲಗೂನ ಭೆಟ್ಟಿ ಆಗೋಣು.')).toBeVisible()
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByText("Too late, I'm almost here! See you soon.")).toBeVisible()
  await expect(page.getByText('Thank you! We are not taking new names anymore.')).toBeVisible()
  expect(await stored(page, 'hesraata-draft')).toBeNull()
})

test('once announced, the link shows the name, who suggested it and who guessed closest', async ({ page }) => {
  // Stands in for the published announcement row, so other tests running at
  // the same time still see the form. The database tests check the real rules.
  await page.route('**/rest/v1/announcement*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        baby_name: 'Test Baby', birth_date: '2027-03-02', message: 'Thank you all!',
        suggested_by: 'Ajji', closest_first: 'Kaka', closest_second: 'Maushi', closest_third: null,
      }),
    }),
  )
  await page.goto('/')
  await expect(page.locator('.announce-title')).toHaveText('ನಾ ಬಂದೆ! ನನ್ನ ಹೆಸರು Test Baby')
  await expect(page.getByText('Born March 2nd, 2027')).toBeVisible()
  await expect(page.locator('.announce-closest li')).toHaveText(['Kaka', 'Maushi'])
  await expect(page.getByText('Thank you all!')).toBeVisible()
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('.announce-title')).toHaveText("I'm here! My name is Test Baby")
  await expect(page.getByText('Name suggested by')).toBeVisible()
  await expect(page.locator('form')).toHaveCount(0)
})
