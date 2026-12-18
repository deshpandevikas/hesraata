// The thank-you note: ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ, a line from the baby signed with a
// footprint, then the parents' lines: the Shakespeare line, one line picked at
// random, and a fixed line. Each shows in Kannada or English, following the
// switch at the top. The Kannada was written and checked by the parents;
// change it only with them.
import { h } from '../dom'
import { langSwitch, line, type BilingualLine } from '../lib/language'

export type { BilingualLine }

// From the baby. No Kannada yet, so it shows in English in both modes.
export const BABY_THANKS: BilingualLine = {
  en: "Thank you for helping name me! I can't wait to meet you.",
}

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

// At the top when someone opens the link again after sending.
export const ALREADY_SENT: BilingualLine = {
  en: 'You have already sent this. Thank you!',
  kn: 'ನೀವು ಆಗಲೇ ಕಳಿಸೀರಿ, ಥ್ಯಾಂಕ್ಸ್!',
}

// The button on the thank-you screens: an empty form, for more names from
// the same person or for the next person on the same phone.
export const SEND_MORE: BilingualLine = {
  en: 'Send more name ideas',
  kn: 'ಇನ್ನೂ ಹೆಸರು ಹೊಳದಾವ? ಕಳಿಸ್ರಿ!',
}

// Above the form when a half-filled one comes back, with a link to clear it,
// in case it is someone else's on a shared phone.
export const KEPT_DRAFT: BilingualLine = {
  en: 'We kept what you typed last time.',
  kn: 'ನೀವು ಹೋದಸಲ ಬರದದ್ದು ಇಟ್ಟೇವಿ.',
}
export const START_FRESH: BilingualLine = {
  en: 'Start fresh',
  kn: 'ಹೊಸದಾಗಿ ಶುರು ಮಾಡ್ರಿ',
}

// From the baby on the closed page, after the deadline.
export const CLOSED_LINE: BilingualLine = {
  en: "Too late, I'm almost here! See you soon.",
  kn: 'ತಡ ಆತು, ನಾ ಬರೋ ಹೊತ್ತಾತು! ಲಗೂನ ಭೆಟ್ಟಿ ಆಗೋಣು.',
}

// The birth announcement's words. The name and the people come from the parents.
export const ANNOUNCEMENT = {
  here: { en: "I'm here!", kn: 'ನಾ ಬಂದೆ!' },
  name: { en: 'My name is', kn: 'ನನ್ನ ಹೆಸರು' },
  suggestedBy: { en: 'Name suggested by', kn: 'ಈ ಹೆಸರು ಹೇಳಿದವರು' },
  closest: { en: 'Guessed closest', kn: 'ಹತ್ತಿರ ಊಹಿಸಿದವರು' },
} satisfies Record<string, BilingualLine>

// One line in the chosen language.
export function bilingual(text: BilingualLine, className = ''): HTMLElement {
  return line('p', { class: `bilingual ${className}`.trim() }, text)
}

// `name` is what the baby calls them (or their first name). `random` is there
// so tests can choose which line appears.
export function renderThanksNote(name: string | BilingualLine, random: () => number = Math.random): HTMLElement {
  const who = typeof name === 'string' ? { en: name, kn: name } : name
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
          line('span', { class: 'kn-heading' }, { en: `Thank you, ${who.en}!`, kn: `ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ, ${who.kn}!` }),
        ),
      ),
    ),
    langSwitch(),
    h('div', { class: 'thanks-body' },
      h('div', { class: 'baby-note' },
        h('img', { src: '/baby-laughing.svg', alt: '', width: 44, height: 44 }),
        h('div', { class: 'bubble' }, line('p', {}, BABY_THANKS)),
      ),
      h('img', { class: 'footprints', src: '/footprints.svg', alt: 'Signed with a footprint', width: 40, height: 30 }),
      bilingual(SHAKESPEARE_LINE),
      bilingual(ROTATING_LINES[index]),
      bilingual(FIXED_LINE),
    ),
  )
}
