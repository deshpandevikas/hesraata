// @vitest-environment happy-dom
// The thank-you note shown after someone presses Send.
import { describe, it, expect } from 'vitest'
import { renderThanksNote, ROTATING_LINES, FIXED_LINE, SHAKESPEARE_LINE } from '../../src/public/thanks'

describe('thank-you note', () => {
  it('shows ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ with the name, the Shakespeare line, one rotating line and the fixed line, each in English and Kannada', () => {
    expect(ROTATING_LINES).toHaveLength(2)

    ROTATING_LINES.forEach((line, i) => {
      // Pick each rotating line in turn by controlling the random number.
      const note = renderThanksNote('Asha', () => (i + 0.5) / ROTATING_LINES.length)
      const text = note.textContent ?? ''

      expect(text).toContain('ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ, Asha!')
      expect(text).toContain('Thank you, Asha!')
      expect(text).toContain(SHAKESPEARE_LINE.en)
      expect(text).toContain(SHAKESPEARE_LINE.kn)
      expect(text).toContain(line.en)
      expect(text).toContain(line.kn)
      expect(text).toContain(FIXED_LINE.en)
      expect(text).toContain(FIXED_LINE.kn)

      // Only one rotating line at a time.
      const others = ROTATING_LINES.filter((_, j) => j !== i)
      for (const other of others) expect(text).not.toContain(other.en)
    })
  })
})

describe('thank-you note safety', () => {
  it('shows a name with hidden page code as plain text, so nothing runs', () => {
    const attack = '<img src=x onerror="window.__hacked = true">'
    const note = renderThanksNote(attack, () => 0)
    document.body.appendChild(note)
    expect(note.querySelector('img')).toBeNull()
    expect(note.textContent).toContain(attack)
  })
})
