// The public page: intro, countdown, form, thank-you, and the closed message.
import { h, clear } from '../dom'
import { DEADLINE, MAX_NAME_LENGTH, MAX_NAMES_PER_SIDE } from '../config'
import { countdownText, isOpen, lastDayLabel } from '../lib/deadline'
import { longCalendarDate, shiftCalendarDate } from '../lib/dates'
import { predictionLines } from '../lib/predictionCard'
import { sendEntry, type FormValues, type Parent, type Sex } from '../lib/submit'
import { parentLabels, settings } from '../settings'
import { serverNow, supabase } from '../supabase'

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

function heading(): HTMLElement {
  return h('h1', {}, `Baby ${settings.familyName},`, h('br'), h('span', { class: 'accent', text: 'coming soon' }))
}

function intro(): HTMLElement {
  return h('section', { class: 'intro' },
    h('p', { class: 'lead', text: `We are expecting our first baby around ${longCalendarDate(settings.dueDate)}. We would love your help picking a name.` }),
    h('p', { text: 'We do not know yet if it is a boy or a girl, so we are collecting both. A name that works for either is also welcome.' }),
    h('p', { text: 'Nothing is decided. We will see what fits once the baby is here, and some names depend on the nakshatra. So these are ideas, not a shortlist. We will keep the final choice to ourselves until the day.' }),
    h('p', { text: 'There is also a small guessing section at the end, just for fun.' }),
    h('p', { class: 'small', text: `Takes two minutes. Last date to send: ${lastDayLabel()}.` }),
    h('p', { class: 'countdown', text: countdownText(new Date()) }),
  )
}

// ---------------------------------------------------------------- form parts

type NameSide = { inputs: HTMLInputElement[]; noIdea: HTMLInputElement; element: HTMLElement }

function nameSide(side: Sex): NameSide {
  const label = side === 'boy' ? 'Boy name' : 'Girl name'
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
      'aria-label': i === 0 ? undefined : `${label} ${i + 1}`,
    }),
  )
  const extras = inputs.slice(1).map((input) => h('div', { class: 'extra-name', hidden: true }, input))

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
    h('label', { for: `${side}-0`, text: label }),
    inputs[0],
    ...extras,
    h('div', { class: 'name-side-foot' },
      addButton,
      h('label', { class: 'check' }, noIdea, h('span', { text: 'No idea' })),
    ),
  )
  return { inputs, noIdea, element }
}

// Two big buttons. Tap one to pick it, tap it again to un-pick.
function choice<T extends string>(question: string, options: { value: T; label: string }[]) {
  let value: T | null = null
  const buttons = options.map((o) => {
    const b = h('button', { type: 'button', class: 'pill', 'aria-pressed': 'false', text: o.label })
    b.addEventListener('click', () => {
      value = value === o.value ? null : o.value
      buttons.forEach((other, i) => other.setAttribute('aria-pressed', String(options[i].value === value)))
    })
    return b
  })
  const element = h('div', { class: 'field', role: 'group', 'aria-label': question },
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
  const meaning = h('textarea', { id: 'meaning', rows: 3, maxlength: 500 })
  const doNotUse = h('input', { type: 'text', id: 'do-not-use', maxlength: 60 })

  const parents: { value: Parent; label: string }[] = [
    { value: 'dad', label: settings.dadName },
    { value: 'mom', label: settings.momName },
  ]
  const sex = choice<Sex>('Boy or girl?', [{ value: 'boy', label: 'Boy' }, { value: 'girl', label: 'Girl' }])
  const date = h('input', {
    type: 'date',
    id: 'birth-date',
    min: shiftCalendarDate(settings.dueDate, -19),
    max: shiftCalendarDate(settings.dueDate, 19),
  })
  const weight = weightSlider()
  const looksLike = choice<Parent>('Who will the baby look like?', parents)
  const stricter = choice<Parent>('Who will be the stricter parent?', parents)
  const advice = h('input', { type: 'text', id: 'advice', maxlength: 200 })

  // Hidden from people, tempting to bots.
  const honeypot = h('input', { type: 'text', name: 'website', tabindex: -1, autocomplete: 'off' })

  const status = h('p', { class: 'form-status', role: 'status' })
  const send = h('button', { type: 'submit', class: 'send', text: 'Send my ideas' })

  const form = h('form', { class: 'card form', novalidate: false },
    h('div', { class: 'field' }, h('label', { for: 'sender', text: 'Your name' }), senderName),
    boys.element,
    girls.element,
    h('details', { class: 'extras' },
      h('summary', { text: 'Add a meaning, or a name to avoid' }),
      h('div', { class: 'field' }, h('label', { for: 'meaning', text: 'What does it mean?' }), meaning),
      h('div', { class: 'field' }, h('label', { for: 'do-not-use', text: 'Any name you do NOT want us to use?' }), doNotUse),
    ),
    h('details', { class: 'game' },
      h('summary', {},
        h('span', { class: 'game-kicker', text: 'Just for fun' }),
        h('span', { class: 'game-title', text: 'Make your guesses' }),
      ),
      h('p', { class: 'small', text: 'All optional. We will tell you who guessed closest.' }),
      sex.element,
      h('div', { class: 'field' }, h('label', { for: 'birth-date', text: 'Birth date' }), date),
      weight.element,
      looksLike.element,
      stricter.element,
      h('div', { class: 'field' }, h('label', { for: 'advice', text: 'One piece of advice for us' }), advice),
    ),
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

  return h('div', { class: 'page' }, heading(), intro(), form)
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
  return h('div', { class: 'page thanks' },
    petals(),
    h('h1', {}, 'Thank you, ', h('span', { class: 'accent', text: `${firstName}!` })),
    h('p', { class: 'lead', text: 'Your ideas reached us. It means a lot that you took the time.' }),
    lines.length > 0 &&
      h('section', { class: 'card prediction' },
        h('p', { class: 'game-kicker', text: lines[0].label.endsWith('names') ? 'Your ideas' : 'Your predictions' }),
        h('dl', {}, ...lines.map((l) => h('div', { class: 'prediction-line' }, h('dt', { text: l.label }), h('dd', { text: l.value })))),
        h('p', { class: 'signature', text: `from ${values.senderName.trim()}` }),
      ),
    h('p', { text: 'We will tell you who guessed closest when the baby arrives. Take a screenshot to remember yours.' }),
  )
}

function closedView(): HTMLElement {
  return h('div', { class: 'page closed' },
    heading(),
    h('section', { class: 'card' },
      h('p', { class: 'lead', text: 'Submissions are closed.' }),
      h('p', { text: 'Thank you to everyone who sent a name or a guess. We loved reading them.' }),
      h('p', { text: 'We will share the news when the baby arrives.' }),
    ),
  )
}
