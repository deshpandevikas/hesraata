// The public page: intro, countdown, form, thank-you, and the closed message.
import { h, clear } from '../dom'
import { DEADLINE, MAX_NAME_LENGTH, MAX_NAMES_PER_SIDE } from '../config'
import { countdownText, isOpen, lastDayLabel } from '../lib/deadline'
import { shiftCalendarDate } from '../lib/dates'
import { guessProgress } from '../lib/guessProgress'
import { predictionLines } from '../lib/predictionCard'
import { sendEntry, type BirthTime, type FirstWord, type FormValues, type Hair, type Parent, type Sex } from '../lib/submit'
import { parentLabels, settings } from '../settings'
import { serverNow, supabase } from '../supabase'
import { bilingual, CLOSEST_LINE, renderThanksNote } from './thanks'
import { cardContent, drawCard, saveCard } from './saveCard'

// English letters, spaces, hyphens, apostrophes and dots.
const NAME_PATTERN = "[A-Za-z][A-Za-z '.\\-]*"

export function renderPublicPage(app: HTMLElement): void {
  document.title = `Baby ${settings.familyName}, coming soon`
  const open = isOpen(new Date())
  showPage(app, open ? formView(app) : closedView())

  // The phone's clock drew the first screen. Ask the server too, and switch to
  // the closed message if the phone's clock was wrong.
  serverNow()
    .then((now) => {
      if (!isOpen(now) && open) showPage(app, closedView())
      const countdown = app.querySelector('.countdown')
      if (countdown && isOpen(now)) countdown.textContent = countdownText(now)
    })
    .catch(() => {})
}

function showPage(app: HTMLElement, view: HTMLElement): void {
  clear(app)
  app.append(view)
  window.scrollTo({ top: 0 })
}

// The red band at the top, like the pallu of an Ilkal saree: ಹೆಸರಾಟ ("the
// name game") in the middle between two Kasuti cross-stitch motifs, then the
// heading.
function band(): HTMLElement {
  return h('header', { class: 'band' },
    h('div', { class: 'band-inner' },
      h('div', { class: 'topbar' },
        h('img', { src: '/kasuti-band.svg', alt: '', width: 30, height: 30 }),
        h('span', { class: 'tag', lang: 'kn', text: 'ಹೆಸರಾಟ', title: 'The name game' }),
        h('img', { src: '/kasuti-band.svg', alt: '', width: 30, height: 30 }),
      ),
      // English for ಹೆಸರಾಟ, right under it. The intro already says a baby is coming.
      h('h1', { text: 'The name game' }),
    ),
  )
}

function intro(): HTMLElement {
  return h('section', { class: 'intro' },
    h('p', { class: 'lead', text: `We are expecting our first baby in ${settings.dueWindow}. Help us pick a name!` }),
    // A little chat: the parents laugh at themselves for starting early, and
    // the baby answers.
    h('div', { class: 'chat-box' },
      chatLine(h('span', { class: 'chat-face', 'aria-hidden': 'true', text: '🤰👨' }),
        'ಕೂಸು ಹುಟ್ಟೋಕಿಂತ ಮೊದಲ ಕುಂಚಗಿ ಹೊಲಿಸಿದಂಗ ಆತು, ಗೊತ್ತದ! ಅಂದ್ರೂ 🤌',
        "Yes, we know. Stitching the baby's cap before the baby is born! But still 🤌"),
      chatLine(h('img', { class: 'chat-face', src: '/baby-face.svg', alt: '', width: 44, height: 44 }),
        'ಹೆಸ್ರು ಇಡೋ ಕೆಲಸ ನಿಮ್ದು, ಅಳೋ ಕೆಲಸ ನಂದು. ಇಲ್ಲೇ ಹೆಸ್ರು ಇಲ್ಲಂದ್ರ ದವಾಖಾನಿಯವ್ರು ನನ್ನ ಮನಿಗೆ ಕಳಸಂಗಿಲ್ಲಂತ! 👶',
        "Naming me is your job, crying is mine. The hospital won't send me home without a name! 👶"),
    ),
    h('p', { text: "Boy or girl? Nobody knows till the baby arrives, so send both! A name that works for either is great too. Send your favorite names, then play the guessing game at the end." }),
    h('p', { class: 'deadline' },
      h('span', { class: 'countdown', text: countdownText(new Date()) }),
      ` Last date: ${lastDayLabel()}. Takes two minutes.`,
    ),
  )
}

// ---------------------------------------------------------------- form parts

type NameSide = { inputs: HTMLInputElement[]; noIdea: HTMLInputElement; element: HTMLElement }

function nameSide(side: Sex): NameSide {
  const word = side === 'boy' ? 'Boy' : 'Girl'
  const inputs = Array.from({ length: MAX_NAMES_PER_SIDE }, (_, i) =>
    h('input', {
      type: 'text',
      id: `${side}-${i}`,
      name: `${side}-${i}`,
      maxlength: MAX_NAME_LENGTH,
      pattern: NAME_PATTERN,
      title: 'English letters only, please',
      autocomplete: 'off',
      autocapitalize: 'words',
      required: i === 0,
      'aria-label': i === 0 ? undefined : `${word} name ${i + 1}`,
    }),
  )
  // Extra boxes, each with an x to take it away again if added by mistake.
  const extras = inputs.slice(1).map((input, i) => {
    const remove = h('button', { type: 'button', class: 'remove-name', 'aria-label': `Remove ${word.toLowerCase()} name ${i + 2}`, text: '×' })
    const row = h('div', { class: 'extra-name', hidden: true }, input, remove)
    remove.addEventListener('click', () => {
      input.value = ''
      row.hidden = true
      addButton.hidden = noIdea.checked
      inputs[0].focus()
    })
    return row
  })

  const addButton = h('button', { type: 'button', class: 'link-button', text: '+ add another' })
  addButton.addEventListener('click', () => {
    const next = extras.find((e) => e.hidden)
    if (!next) return
    next.hidden = false
    next.querySelector('input')?.focus()
    if (!extras.some((e) => e.hidden)) addButton.hidden = true
  })

  const noIdea = h('input', { type: 'checkbox', id: `${side}-no-idea` })
  noIdea.addEventListener('change', () => {
    for (const input of inputs) {
      if (noIdea.checked) input.value = ''
      input.disabled = noIdea.checked
    }
    inputs[0].required = !noIdea.checked
    addButton.hidden = noIdea.checked || !extras.some((e) => e.hidden)
  })

  const element = h('div', { class: 'field name-side' },
    h('label', { for: `${side}-0`, text: `${word} names` }),
    inputs[0],
    ...extras,
    h('div', { class: 'name-side-foot' },
      addButton,
      h('label', { class: 'check' }, noIdea, h('span', { text: 'No idea yet' })),
    ),
  )
  return { inputs, noIdea, element }
}

// Two buttons. Tap one to pick it, tap it again to un-pick. `wide` makes it
// take a whole row of the guessing grid, for answers too long to share one.
function choice<T extends string>(question: string, options: { value: T; label: string }[], wide = false) {
  let value: T | null = null
  const buttons = options.map((o) => {
    const b = h('button', { type: 'button', class: 'pill', 'aria-pressed': 'false', text: o.label })
    b.addEventListener('click', () => {
      value = value === o.value ? null : o.value
      buttons.forEach((other, i) => other.setAttribute('aria-pressed', String(options[i].value === value)))
    })
    return b
  })
  const element = h('div', { class: wide ? 'field wide' : 'field', role: 'group', 'aria-label': question },
    h('p', { class: 'field-label', text: question }),
    h('div', { class: 'pills' }, ...buttons),
  )
  return { element, get: () => value }
}

function weightSlider() {
  let touched = false
  const slider = h('input', { type: 'range', id: 'weight', min: 2, max: 4.5, step: 0.1, value: 3.2 })
  const shown = h('output', { for: 'weight', class: 'weight-value', text: 'Slide to guess' })
  slider.addEventListener('input', () => {
    touched = true
    shown.textContent = `${Number(slider.value).toFixed(1)} kg`
  })
  const element = h('div', { class: 'field' },
    h('div', { class: 'field-row' }, h('label', { for: 'weight', text: 'Weight' }), shown),
    slider,
    h('div', { class: 'range-ends' }, h('span', { text: '2 kg' }), h('span', { text: '4.5 kg' })),
  )
  return { element, get: () => (touched ? Math.round(Number(slider.value) * 10) / 10 : null) }
}

// ---------------------------------------------------------------- views

function formView(app: HTMLElement): HTMLElement {
  const senderName = h('input', { type: 'text', id: 'sender', required: true, maxlength: 50, autocomplete: 'name', autocapitalize: 'words' })
  const boys = nameSide('boy')
  const girls = nameSide('girl')
  const meaning = h('textarea', { id: 'meaning', rows: 2, maxlength: 500 })
  const doNotUse = h('input', { type: 'text', id: 'do-not-use', maxlength: 60, 'aria-describedby': 'do-not-use-hint' })

  const parents: { value: Parent; label: string }[] = [
    { value: 'mom', label: settings.momName },
    { value: 'dad', label: settings.dadName },
  ]
  const sex = choice<Sex>('Boy or girl?', [{ value: 'boy', label: 'Boy' }, { value: 'girl', label: 'Girl' }])
  const date = h('input', {
    type: 'date',
    id: 'birth-date',
    min: shiftCalendarDate(settings.dueDate, -19),
    max: shiftCalendarDate(settings.dueDate, 19),
  })
  const weight = weightSlider()
  // Short questions so the one-tap guesses fit two to a row on a phone.
  const looksLike = choice<Parent>('Baby looks like?', parents)
  const stricter = choice<Parent>('Stricter parent?', parents)
  const spoils = choice<Parent>('Spoils the baby more?', parents)
  const firstWord = choice<FirstWord>("Baby's first word?", [{ value: 'amma', label: 'Amma' }, { value: 'appa', label: 'Appa' }])
  const birthTime = choice<BirthTime>('Born in the day or night?', [{ value: 'day', label: 'Day' }, { value: 'night', label: 'Night' }])
  const hair = choice<Hair>('Hair at birth?', [{ value: 'lots', label: 'Lots of hair' }, { value: 'little', label: 'Hardly any' }])
  const advice = h('input', { type: 'text', id: 'advice', maxlength: 200 })

  // Hidden from people, tempting to bots.
  const honeypot = h('input', { type: 'text', name: 'website', tabindex: -1, autocomplete: 'off' })

  const status = h('p', { class: 'form-status', role: 'status' })
  const send = h('button', { type: 'submit', class: 'send', text: 'Send my ideas' })

  // The game card, with a counter that goes up as guesses are made.
  const answers = () => [
    sex.get(), firstWord.get(), looksLike.get(), stricter.get(), spoils.get(),
    birthTime.get(), hair.get(), weight.get(), date.value,
  ]
  const counter = h('p', { class: 'game-count', role: 'status', text: guessProgress(answers()) })
  const updateCounter = () => {
    counter.textContent = guessProgress(answers())
    counter.classList.toggle('done', counter.textContent.startsWith('All'))
  }
  const game = h('section', { class: 'game', 'aria-labelledby': 'game-title' },
    h('div', { class: 'game-head' },
      h('p', { class: 'game-optional', text: 'Optional, but more fun if you guess!' }),
      h('h2', { class: 'game-title', id: 'game-title', text: 'Guessing game' }),
      h('p', { class: 'game-sub', text: "Guess what our baby will be like. When the baby arrives, we'll see who guessed closest." }),
    ),
    counter,
    h('div', { class: 'quick-grid' },
      sex.element,
      firstWord.element,
      looksLike.element,
      stricter.element,
      spoils.element,
      birthTime.element,
      hair.element,
    ),
    weight.element,
    h('div', { class: 'field' }, h('label', { for: 'birth-date', text: 'Birth date' }), date),
  )
  for (const type of ['click', 'input', 'change']) game.addEventListener(type, updateCounter)

  const form = h('form', { class: 'card form', novalidate: false },
    h('div', { class: 'field' }, h('label', { for: 'sender', text: 'Your name' }), senderName),
    boys.element,
    girls.element,
    // Shown open, not folded away, so nobody misses them.
    h('div', { class: 'extras' },
      h('div', { class: 'field' }, h('label', { for: 'meaning' }, 'What does the name mean? ', h('span', { class: 'optional', text: '(optional)' })), meaning),
      h('div', { class: 'field' }, h('label', { for: 'do-not-use' }, 'Any name you do NOT want us to use? ', h('span', { class: 'optional', text: '(optional)' })), doNotUse,
        h('p', { class: 'small hint', id: 'do-not-use-hint', text: 'More than one is fine. Put commas between them.' }),
      ),
    ),
    // The game is open from the start. One-tap guesses come first, packed two
    // to a row, so it looks quick; the slower ones come last.
    game,
    // Advice is not a guess, so it sits outside the game.
    h('div', { class: 'field' }, h('label', { for: 'advice' }, 'One piece of advice for us ', h('span', { class: 'optional', text: '(optional)' })), advice),
    h('div', { class: 'honeypot', 'aria-hidden': 'true' }, h('label', { text: 'Leave this empty' }, honeypot)),
    send,
    status,
  )

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const values: FormValues = {
      senderName: senderName.value,
      boyNames: boys.inputs.map((i) => i.value),
      boyNoIdea: boys.noIdea.checked,
      girlNames: girls.inputs.map((i) => i.value),
      girlNoIdea: girls.noIdea.checked,
      meaning: meaning.value,
      doNotUse: doNotUse.value,
      guessSex: sex.get(),
      guessDate: date.value || null,
      guessWeightKg: weight.get(),
      guessLooksLike: looksLike.get(),
      guessStricter: stricter.get(),
      guessFirstWord: firstWord.get(),
      guessHair: hair.get(),
      guessBirthTime: birthTime.get(),
      guessSpoils: spoils.get(),
      advice: advice.value,
      honeypot: honeypot.value,
    }

    send.disabled = true
    send.textContent = 'Sending...'
    status.textContent = ''
    const result = await sendEntry(values, {
      save: async (entry) => supabase.rpc('submit_entry', entry),
      serverNow,
      deadline: DEADLINE,
    })

    if (result === 'sent') return showPage(app, thanksView(values))
    if (result === 'closed') return showPage(app, closedView())
    send.disabled = false
    send.textContent = 'Send my ideas'
    status.textContent = 'Sorry, that did not go through. Please check your internet and try again.'
  })

  return h('div', {}, band(), h('div', { class: 'page' }, intro(), form))
}

// The baby, in a small speech bubble under "Your name": the baby jokes about
// itself, never about the reader. Wording checked by the parents.
// One line of the chat: a face, then a speech bubble in Kannada and English.
function chatLine(face: HTMLElement, kn: string, en: string): HTMLElement {
  return h('div', { class: 'chat' },
    h('span', { class: 'chat-who' }, face),
    h('div', { class: 'bubble' },
      h('p', { lang: 'kn', text: kn }),
      h('p', { class: 'bubble-en', text: en }),
    ),
  )
}

function petals(): HTMLElement {
  const box = h('div', { class: 'petals', 'aria-hidden': 'true' })
  for (let i = 0; i < 18; i++) {
    const p = h('span', { class: 'petal' })
    p.style.left = `${Math.round(Math.random() * 100)}%`
    p.style.animationDelay = `${(Math.random() * 1.2).toFixed(2)}s`
    p.style.animationDuration = `${(2.6 + Math.random() * 1.6).toFixed(2)}s`
    box.append(p)
  }
  return box
}

function thanksView(values: FormValues): HTMLElement {
  const firstName = values.senderName.trim().split(/\s+/)[0]
  const lines = predictionLines(values, parentLabels)
  return h('div', { class: 'thanks' },
    petals(),
    renderThanksNote(firstName),
    h('div', { class: 'page thanks-rest' },
    lines.length > 0 &&
      h('section', { class: 'card prediction' },
        h('h2', { class: 'prediction-title', text: `${firstName}'s ${lines[0].label.endsWith('names') ? 'ideas' : 'predictions'}` }),
        h('dl', {}, ...lines.map((l) => h('div', { class: 'prediction-line' }, h('dt', { text: l.label }), h('dd', { text: l.value })))),
      ),
    lines.length > 0 && saveButton(values),
    bilingual(CLOSEST_LINE, 'closest'),
    ),
  )
}

// Saves the prediction card as a picture: the share sheet on phones, a
// download on laptops.
function saveButton(values: FormValues): HTMLElement {
  const button = h('button', { type: 'button', class: 'send save-card', text: 'Save my card' })
  const status = h('p', { class: 'small save-status', role: 'status' })
  button.addEventListener('click', async () => {
    button.disabled = true
    status.textContent = ''
    try {
      const content = cardContent(values, parentLabels, settings.familyName)
      const blob = await drawCard(content)
      const firstName = values.senderName.trim().split(/\s+/)[0].toLowerCase()
      const result = await saveCard(blob, `${firstName}-predictions.png`)
      if (result === 'downloaded') status.textContent = 'Saved to your downloads.'
    } catch {
      status.textContent = 'Could not save it. A screenshot works too!'
    } finally {
      button.disabled = false
    }
  })
  return h('div', { class: 'save-card-box' }, button, status)
}

function closedView(): HTMLElement {
  return h('div', {},
    band(),
    h('div', { class: 'page closed' },
    h('section', { class: 'card' },
      h('p', { class: 'lead', text: 'Submissions are closed.' }),
      h('p', { text: 'Thank you to everyone who sent a name or a guess. We loved reading them.' }),
      h('p', { text: 'We will share the news when the baby arrives.' }),
      ),
    ),
  )
}
