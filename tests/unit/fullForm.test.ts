// @vitest-environment happy-dom
// Fills in the whole public form, the way a person would, and checks that
// every answer, old and new, reaches the save call.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const rpc = vi.fn(async () => ({ error: null }))
vi.mock('../../src/supabase', () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpc(...(args as [])),
    // No announcement yet, so the form shows.
    from: () => ({ select: () => ({ maybeSingle: async () => ({ data: null }) }) }),
  },
  serverNow: async () => new Date('2027-01-01T12:00:00Z'),
}))

import { renderPublicPage, NAME_PATTERN } from '../../src/public/page'

function group(label: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`[role="group"][aria-label="${label}"]`)
  if (!el) throw new Error(`no question "${label}"`)
  return el
}

function tap(label: string, answer: string | number): void {
  const buttons = [...group(label).querySelectorAll('button')]
  const button = typeof answer === 'number' ? buttons[answer] : buttons.find((b) => b.textContent?.trim() === answer)
  if (!button) throw new Error(`no answer "${answer}" for "${label}"`)
  button.click()
}

function type(id: string, value: string): void {
  const input = document.getElementById(id) as HTMLInputElement
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-01T12:00:00Z'))
  rpc.mockClear()
  document.body.innerHTML = '<div id="app"></div>'
  // Each test starts as a first visit: no saved form, nothing sent before.
  localStorage.clear()
})
afterEach(() => vi.useRealTimers())

describe('the whole public form', () => {
  it('sends every answer, including what the baby calls them and their promise', async () => {
    const app = document.getElementById('app')!
    renderPublicPage(app)

    type('sender', 'Asha Rao')
    type('boy-0', 'Aarav')
    type('girl-0', 'ದಿಯಾ')
    type('meaning', 'Peaceful')
    type('do-not-use', 'Bob')
    tap('What will the baby call you?', 'Ajji')
    tap('Boy or girl?', 'Girl')
    tap("Baby's first word?", 'Amma')
    tap('Baby looks like?', 1)
    tap('Stricter parent?', 0)
    tap('Spoils the baby more?', 1)
    tap('Born in the day or night?', 'Night')
    tap('Hair at birth?', 'Lots of hair')
    tap("Baby's weight in kg?", 'Over 3.5')
    type('birth-date', '2027-03-02')
    tap('When you meet the baby, you will...', 'Tell a story')
    type('advice', 'Sleep when the baby sleeps')

    app.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await vi.waitFor(() => expect(rpc).toHaveBeenCalledTimes(1))

    expect(rpc).toHaveBeenCalledWith('submit_entry', {
      sender_name: 'Asha Rao',
      boy_names: ['Aarav'],
      girl_names: ['ದಿಯಾ'],
      meaning: 'Peaceful',
      do_not_use: 'Bob',
      guess_sex: 'girl',
      guess_date: '2027-03-02',
      guess_weight: 'over',
      guess_looks_like: 'dad',
      guess_stricter: 'mom',
      advice: 'Sleep when the baby sleeps',
      guess_first_word: 'amma',
      guess_hair: 'lots',
      guess_birth_time: 'night',
      guess_spoils: 'dad',
      relation: 'ajji',
      promise: 'story',
    })
  })

  it('says plainly when the entry limit is reached, and otherwise asks them to check their internet', async () => {
    const app = document.getElementById('app')!
    const send = async () => {
      app.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await vi.waitFor(() => expect(app.querySelector('.form-status')!.textContent).not.toBe(''))
      return app.querySelector('.form-status')!.textContent
    }
    renderPublicPage(app)
    type('sender', 'Asha')
    type('boy-0', 'Aarav')
    type('girl-0', 'Diya')

    rpc.mockResolvedValueOnce({ error: { code: '54000', message: 'The entry limit has been reached' } } as never)
    expect(await send()).toBe('We have all the entries we can take. Thank you!')

    app.querySelector('.form-status')!.textContent = ''
    rpc.mockResolvedValueOnce({ error: { code: '500', message: 'network' } } as never)
    expect(await send()).toBe('Sorry, that did not go through. Please check your internet and try again.')
  })

  it('lets a name be typed in Kannada as well as English letters', () => {
    const name = new RegExp(`^(?:${NAME_PATTERN})$`, 'v')
    expect(name.test('ದಿಯಾ')).toBe(true)
    expect(name.test('ಶ್ರೀನಿವಾಸ')).toBe(true)
    expect(name.test('Aarav')).toBe(true)
    expect(name.test('<script>')).toBe(false)
  })
})
