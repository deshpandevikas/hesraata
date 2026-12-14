// The thank-you note: ಭಾಳ ಧನ್ಯವಾದ, one line picked at random, and a fixed
// line, each in English and North Karnataka Kannada. The Kannada was written
// and checked by the parents; change it only with them.
import { h } from '../dom'

export type BilingualLine = { en: string; kn: string }

// One of these is shown per person, so shared screenshots differ a little.
export const ROTATING_LINES: BilingualLine[] = [
  {
    en: 'They say it takes a village to raise a child. Ours started early.',
    kn: 'ಒಂದು ಕೂಸನ್ನ ಬೆಳಸ್ಲಿಕ್ಕೆ ಇಡೀ ಊರ ಬೇಕು ಅಂತಾರ. ನಮ್ಮೂರು ಈಗಲೇ ಕೆಲಸಕ್ಕ ಹತ್ತೇದ.',
  },
  {
    en: "Shakespeare asked what's in a name. Quite a lot, it turns out.",
    kn: 'ಹೆಸರಾಗ ಏನದ ಅಂತ ಶೇಕ್ಸ್‌ಪಿಯರ್ ಕೇಳಿದ್ದ. ಭಾಳ ಅದ ಅಂತ ಈಗ ನಮಗ ಗೊತ್ತಾತು.',
  },
  {
    en: 'Many hands make light work, even when the work is picking a name.',
    kn: 'ಭಾಳ ಕೈ ಕೂಡಿದ್ರ ಕೆಲಸ ಹಗುರ. ಹೆಸರ ಹುಡುಕೋ ಕೆಲಸನೂ ಅಷ್ಟ.',
  },
]

export const FIXED_LINE: BilingualLine = {
  en: 'One day we will tell this baby how many people helped pick a name. You will be one of them.',
  kn: 'ಹೆಸರ ಹುಡುಕ್ಲಿಕ್ಕೆ ಎಷ್ಟ ಮಂದಿ ಸಹಾಯ ಮಾಡಿದ್ರು ಅಂತ ಒಂದಿನ ಈ ಕೂಸಿಗೆ ಹೇಳ್ತೇವಿ. ಅವರೊಳಗ ನೀವೂ ಒಬ್ಬರು.',
}

// Shown under the prediction card.
export const CLOSEST_LINE: BilingualLine = {
  en: 'We will tell you who guessed closest when the baby arrives. Take a screenshot to remember yours.',
  kn: 'ಕೂಸು ಬಂದ ಮ್ಯಾಲೆ ಯಾರ ಊಹೆ ಹತ್ರ ಇತ್ತು ಅಂತ ಹೇಳ್ತೇವಿ. ನಿಮ್ದು ನೆನಪಿರಲಿ ಅಂತ ಒಂದು ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ತಗೊಳ್ರಿ.',
}

export function bilingual(line: BilingualLine, className = ''): HTMLElement {
  return h('div', { class: `bilingual ${className}`.trim() },
    h('p', { class: 'en', text: line.en }),
    h('p', { class: 'kn', lang: 'kn', text: line.kn }),
  )
}

// `random` is there so tests can choose which line appears.
export function renderThanksNote(firstName: string, random: () => number = Math.random): HTMLElement {
  const index = Math.min(ROTATING_LINES.length - 1, Math.floor(random() * ROTATING_LINES.length))
  return h('section', { class: 'card thanks-note' },
    h('h1', {},
      h('span', { class: 'kn-heading', lang: 'kn', text: `ಭಾಳ ಧನ್ಯವಾದ, ${firstName}!` }),
      h('span', { class: 'en-heading', text: `Thank you, ${firstName}!` }),
    ),
    bilingual(ROTATING_LINES[index]),
    bilingual(FIXED_LINE),
  )
}
