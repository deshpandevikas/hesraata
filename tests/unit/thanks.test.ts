// @vitest-environment happy-dom
// The thank-you note shown after someone presses Send.
import { describe, it, expect } from 'vitest'
import { renderThanksNote, ROTATING_LINES, FIXED_LINE } from '../../src/public/thanks'

describe('thank-you note', () => {
  it('shows ಭಾಳ ಧನ್ಯವಾದ with the name, one rotating line and the fixed line, each in English and Kannada', () => {
    expect(ROTATING_LINES).toHaveLength(3)

    ROTATING_LINES.forEach((line, i) => {
      // Pick each rotating line in turn by controlling the random number.
      const note = renderThanksNote('Asha', () => (i + 0.5) / ROTATING_LINES.length)
      const text = note.textContent ?? ''

      expect(text).toContain('ಭಾಳ ಧನ್ಯವಾದ, Asha!')
      expect(text).toContain('Thank you, Asha!')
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
