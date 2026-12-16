// @vitest-environment happy-dom
// The thank-you note shown after someone presses Send. It shows one language
// at a time: Kannada first, English after the switch at the top.
import { describe, it, expect, afterEach } from 'vitest'
import { renderThanksNote, ROTATING_LINES, FIXED_LINE, SHAKESPEARE_LINE, BABY_THANKS } from '../../src/public/thanks'
import { setLang } from '../../src/lib/language'
import { soundKey } from '../../src/admin/views'

afterEach(() => setLang('kn'))

describe('thank-you note', () => {
  it('shows ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ with the name, the Shakespeare line, one rotating line and the fixed line, in Kannada only by default', () => {
    expect(ROTATING_LINES).toHaveLength(2)

    ROTATING_LINES.forEach((line, i) => {
      // Pick each rotating line in turn by controlling the random number.
      const note = renderThanksNote('Asha', () => (i + 0.5) / ROTATING_LINES.length)
      const text = note.textContent ?? ''

      expect(text).toContain('ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ, Asha!')
      expect(text).not.toContain('Thank you, Asha!')
      expect(text).toContain(SHAKESPEARE_LINE.kn)
      expect(text).not.toContain(SHAKESPEARE_LINE.en)
      expect(text).toContain(line.kn)
      expect(text).toContain(FIXED_LINE.kn)
      expect(text).not.toContain(FIXED_LINE.en)

      // Only one rotating line at a time.
      const others = ROTATING_LINES.filter((_, j) => j !== i)
      for (const other of others) expect(text).not.toContain(other.kn!)
    })
  })

  it('switches every line to English, and shows English for a line with no Kannada yet', () => {
    const note = renderThanksNote('Asha', () => 0)
    // The baby's line has no Kannada yet, so it shows in English even now.
    expect(BABY_THANKS.kn).toBeUndefined()
    expect(note.textContent).toContain(BABY_THANKS.en)

    setLang('en')
    const text = note.textContent ?? ''
    expect(text).toContain('Thank you, Asha!')
    expect(text).not.toContain('ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ')
    expect(text).toContain(SHAKESPEARE_LINE.en)
    expect(text).not.toContain(SHAKESPEARE_LINE.kn!)
    expect(text).toContain(BABY_THANKS.en)

    setLang('kn')
    expect(note.textContent).toContain(SHAKESPEARE_LINE.kn)
  })

  it('counts the same name typed in Kannada by two people as a repeat', () => {
    expect(soundKey('ದಿಯಾ')).toBe(soundKey(' ದಿಯಾ '))
    expect(soundKey('ದಿಯಾ')).not.toBe('')
    expect(soundKey('ದಿಯಾ')).not.toBe(soundKey('ಮೀರಾ'))
  })
})

describe('thank-you note safety', () => {
  it('shows a name with hidden page code as plain text, so nothing runs', () => {
    const attack = '<img src=x onerror="window.__hacked = true">'
    const note = renderThanksNote(attack, () => 0)
    document.body.appendChild(note)
    expect(note.querySelector('img:not([src^="/"])')).toBeNull()
    expect(note.textContent).toContain(attack)
  })
})
