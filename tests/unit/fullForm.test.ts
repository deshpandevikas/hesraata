// @vitest-environment happy-dom
// Fills in the whole public form, the way a person would, and checks that
// every answer, old and new, reaches the save call.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const rpc = vi.fn(async () => ({ error: null }))
vi.mock('../../src/supabase', () => ({
  supabase: { rpc: (...args: unknown[]) => rpc(...(args as [])) },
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
})
afterEach(() => vi.useRealTimers())

describe('the whole public form', () => {
  it('sends every answer, including what the baby calls them, their side and their promise', async () => {
    const app = document.getElementById('app')!
    renderPublicPage(app)

    type('sender', 'Asha Rao')
    type('boy-0', 'Aarav')
    type('girl-0', 'ದಿಯಾ')
    type('meaning', 'Peaceful')
    type('do-not-use', 'Bob')
    tap('What will I call you?', 'Ajji')
    tap('Whose side are you from?', 2)
    tap('Boy or girl?', 'Girl')
    tap("Baby's first word?", 'Amma')
    tap('Baby looks like?', 1)
    tap('Stricter parent?', 0)
    tap('Spoils the baby more?', 1)
    tap('Born in the day or night?', 'Night')
    tap('Hair at birth?', 'Lots of hair')
    // 3.2 kg: the test browser does its 0.1 kg step check with rounding
    // errors, and 3.2 is the only value from 2 to 4.5 it gets right.
    type('weight', '3.2')
    type('birth-date', '2027-03-02')
    tap('When we meet, I will...', 'Tell you a story')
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
      guess_weight_kg: 3.2,
      guess_looks_like: 'dad',
      guess_stricter: 'mom',
      advice: 'Sleep when the baby sleeps',
      guess_first_word: 'amma',
      guess_hair: 'lots',
      guess_birth_time: 'night',
      guess_spoils: 'dad',
      relation: 'ajji',
      side: 'both',
      promise: 'story',
    })
  })

  it('lets a name be typed in Kannada as well as English letters', () => {
    const name = new RegExp(`^(?:${NAME_PATTERN})$`, 'v')
    expect(name.test('ದಿಯಾ')).toBe(true)
    expect(name.test('ಶ್ರೀನಿವಾಸ')).toBe(true)
    expect(name.test('Aarav')).toBe(true)
    expect(name.test('<script>')).toBe(false)
  })
})
