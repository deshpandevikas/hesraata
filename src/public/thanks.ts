// The thank-you note: ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ, the Shakespeare line, one line picked at
// random, and a fixed line, each in English and North Karnataka Kannada. The
// Kannada was written and checked by the parents; change it only with them.
import { h } from '../dom'

export type BilingualLine = { en: string; kn: string }

// Shown to everyone, first.
export const SHAKESPEARE_LINE: BilingualLine = {
  en: "Shakespeare asked what's in a name. Quite a lot, it turns out.",
  kn: 'ಹೆಸರಾಗ ಏನದ ಅಂತ ಶೇಕ್ಸ್‌ಪಿಯರ್ ಕೇಳ್ತಿದ್ರು. ಭಾಳ ಅದ ಅಂತ ಈಗ ನಮಗ ಗೊತ್ತಾತು.',
}

// One of these is shown per person, so shared screenshots differ a little.
export const ROTATING_LINES: BilingualLine[] = [
  {
    en: 'They say it takes a village to raise a child. Ours started early.',
    kn: 'ಒಂದು ಕೂಸನ್ನ ಬೆಳಸ್ಲಿಕ್ಕೆ ಇಡೀ ಊರ ಬೇಕು ಅಂತಾರ. ನಮ್ಮೂರು ಈಗಲೇ ಕೆಲಸಕ್ಕ ಹತ್ತೇದ.',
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
  en: 'We will tell you who guessed closest when the baby arrives. Save your card or take a screenshot to remember yours.',
  kn: 'ಕೂಸು ಬಂದ ಮ್ಯಾಲೆ ಯಾರ ಊಹೆ ಹತ್ರ ಇತ್ತು ಅಂತ ಹೇಳ್ತೇವಿ. ನಿಮ್ದು ನೆನಪಿರಲಿ ಅಂತ ಸೇವ್ ಆರ ಮಾಡ್ಕೊಳ್ರಿ, ಇಲ್ಲಾ ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಆರ ತಗೊಳ್ರಿ.',
}

export function bilingual(line: BilingualLine, className = ''): HTMLElement {
  // Kannada first, like the heading and the saying on the form.
  return h('div', { class: `bilingual ${className}`.trim() },
    h('p', { class: 'kn', lang: 'kn', text: line.kn }),
    h('p', { class: 'en', text: line.en }),
  )
}

// `random` is there so tests can choose which line appears.
export function renderThanksNote(firstName: string, random: () => number = Math.random): HTMLElement {
  const index = Math.min(ROTATING_LINES.length - 1, Math.floor(random() * ROTATING_LINES.length))
  // The greeting sits in the same red band as the form's heading, so the two
  // screens feel like one page; the note itself stays light below it.
  return h('section', { class: 'thanks-note' },
    h('header', { class: 'band' },
      h('div', { class: 'band-inner' },
        // The two motifs beside ಹೆಸರಾಟ are drawn by the stylesheet here.
        h('div', { class: 'topbar motifs' },
          h('span', { class: 'tag', lang: 'kn', text: 'ಹೆಸರಾಟ' }),
        ),
        h('h1', {},
          h('span', { class: 'kn-heading', lang: 'kn', text: `ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ, ${firstName}!` }),
          h('span', { class: 'en-heading', text: `Thank you, ${firstName}!` }),
        ),
      ),
    ),
    h('div', { class: 'thanks-body' },
      bilingual(SHAKESPEARE_LINE),
      bilingual(ROTATING_LINES[index]),
      bilingual(FIXED_LINE),
    ),
  )
}
