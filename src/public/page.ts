// The public page: intro, countdown, form, thank-you, and the closed message.
import { h, clear } from '../dom'
import { DEADLINE, MAX_NAME_LENGTH, MAX_NAMES_PER_SIDE } from '../config'
import { countdownText, isOpen, lastDayLabel } from '../lib/deadline'
import { shiftCalendarDate } from '../lib/dates'
import { babyMood, guessesDone, guessProgress, type Mood } from '../lib/guessProgress'
import { cardQuote, cardTitle, predictionLines } from '../lib/predictionCard'
import { callName, greeting, PROMISES, RELATIONS, type BabyPromise, type Relation } from '../lib/babyHost'
import { babyReply, DEFAULT_REPLY, nameReaction, type Question } from '../lib/babyReplies'
import { getLang, langSwitch, line, liveText, setLang, type BilingualLine } from '../lib/language'
import { clearDraft, hasContent, loadDraft, loadSent, saveDraft, saveSent, type StoredValues } from '../lib/draft'
import { longCalendarDate } from '../lib/dates'
import { WEIGHT_RANGES, type WeightRange } from '../lib/weight'
import { sendEntry, type BirthTime, type FirstWord, type FormValues, type Hair, type Parent, type Sex } from '../lib/submit'
import { parentLabels, settings } from '../settings'
import { serverNow, supabase } from '../supabase'
import { ALREADY_SENT, ANNOUNCEMENT, bilingual, CLOSED_LINE, CLOSEST_LINE, KEPT_DRAFT, renderThanksNote, SEND_MORE, START_FRESH } from './thanks'
import { cardContent, drawCard, saveCard } from './saveCard'

// English or Kannada letters, spaces, hyphens, apostrophes and dots.
export const NAME_PATTERN = "[A-Za-z\\u0C80-\\u0CFF][A-Za-z\\u0C80-\\u0CFF '.\\-]*"

// The saved announcement row, once the parents publish it after the birth.
export type Announcement = {
  baby_name: string
  birth_date: string
  message: string | null
  suggested_by: string | null
  closest_first: string | null
  closest_second: string | null
  closest_third: string | null
}

export function renderPublicPage(app: HTMLElement): void {
  document.title = `Baby ${settings.familyName}, coming soon`
  const open = isOpen(new Date())
  // A half-filled form comes back as they left it, language too. Someone who
  // already sent and is not halfway through another sees their card.
  const draft = loadDraft()
  if (draft) setLang(draft.lang)
  const sent = loadSent()
  const midway = draft !== null && hasContent(draft.values)
  showPage(app, !open ? closedView() : sent && !midway ? thanksView(app, sent, { returning: true }) : formView(app, draft?.values))

  // After the birth the page becomes the announcement, whatever else it showed.
  let announced = false
  supabase
    .from('announcement')
    .select('baby_name, birth_date, message, suggested_by, closest_first, closest_second, closest_third')
    .maybeSingle()
    .then(({ data }) => {
      if (!data) return
      announced = true
      showPage(app, announcementView(data as Announcement, loadSent()))
    }, () => {})

  // The phone's clock drew the first screen. Ask the server too, and switch to
  // the closed message if the phone's clock was wrong.
  serverNow()
    .then((now) => {
      if (!isOpen(now) && open && !announced) showPage(app, closedView())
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
// heading, then the language switch.
function band(): HTMLElement {
  const header = h('header', { class: 'band' },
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
  // Kannada or English for our quotes and the baby's lines, right under the band.
  return h('div', {}, header, langSwitch())
}

function intro(): HTMLElement {
  return h('section', { class: 'intro' },
    h('p', { class: 'lead', text: `We are expecting our first baby in ${settings.dueWindow}. Help us pick a name!` }),
    // A little chat: the parents laugh at themselves for starting early, and
    // the baby answers.
    h('div', { class: 'chat-box' },
      chatLine(h('span', { class: 'chat-face', 'aria-hidden': 'true', text: '🤰👨' }),
        { kn: 'ಕೂಸು ಹುಟ್ಟೋಕಿಂತ ಮೊದಲ ಕುಂಚಗಿ ಹೊಲಿಸಿದಂಗ ಆತು, ಗೊತ್ತದ! ಅಂದ್ರೂ 🤌',
          en: 'We know, we know. Picking a name before the baby is even here! But still 🤌' }),
      chatLine(h('img', { class: 'chat-face', src: '/baby-face.svg', alt: '', width: 44, height: 44 }),
        { kn: 'ಹೆಸ್ರು ಇಡೋ ಕೆಲಸ ನಿಮ್ದು, ಅಳೋ ಕೆಲಸ ನಂದು. ಇಲ್ಲೇ ಹೆಸ್ರು ಇಲ್ಲಂದ್ರ ದವಾಖಾನಿಯವ್ರು ನನ್ನ ಮನಿಗೆ ಕಳಸಂಗಿಲ್ಲಂತ! 👶',
          en: "Naming me is your job, crying is mine. The hospital won't send me home without a name! 👶" }),
    ),
    h('p', { class: 'deadline' },
      h('span', { class: 'countdown', text: countdownText(new Date()) }),
      ` Last date: ${lastDayLabel()}. Takes two minutes.`,
    ),
  )
}

// ---------------------------------------------------------------- form parts

type NameSide = {
  inputs: HTMLInputElement[]
  noIdea: HTMLInputElement
  element: HTMLElement
  // Fills the boxes back in from a saved draft.
  restore: (names: string[], noIdea: boolean) => void
}

const VALID_NAME = new RegExp(`^(?:${NAME_PATTERN})$`)

function nameSide(side: Sex): NameSide {
  const word = side === 'boy' ? 'Boy' : 'Girl'
  const inputs = Array.from({ length: MAX_NAMES_PER_SIDE }, (_, i) =>
    h('input', {
      type: 'text',
      id: `${side}-${i}`,
      name: `${side}-${i}`,
      maxlength: MAX_NAME_LENGTH,
      pattern: NAME_PATTERN,
      title: 'Letters only, please',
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

  // The baby tries on the name typed last, once they leave the box: people
  // on phones pause mid-name, so a pause is not a finished name. The line
  // hides while they type. Only a name that passes the letters rule; an empty
  // box or "no idea" hides it. Room for it opens once a name is being typed
  // (see the stylesheet), so it never pushes the form down under a tap.
  let last = 0
  let typing = false
  const reaction = h('p', { class: 'baby-says name-reaction', 'aria-live': 'polite' })
  const showReaction = liveText(reaction, () => {
    const name = inputs[last].value.trim()
    return typing || noIdea.checked || !VALID_NAME.test(name) ? null : nameReaction(name, last)
  })
  const room = h('div', { class: 'name-reaction-box' }, reaction)
  const keepRoom = () => room.classList.toggle('has-room', !noIdea.checked && inputs.some((input) => input.value.trim() !== ''))
  inputs.forEach((input, i) => {
    input.addEventListener('input', () => {
      last = i
      typing = true
      keepRoom()
      showReaction()
    })
    input.addEventListener('change', () => {
      last = i
      typing = false
      showReaction()
    })
  })
  noIdea.addEventListener('change', () => {
    keepRoom()
    showReaction()
  })
  extras.forEach((row) => row.querySelector('.remove-name')?.addEventListener('click', () => {
    keepRoom()
    showReaction()
  }))

  const element = h('div', { class: 'field name-side' },
    h('label', { for: `${side}-0`, text: `${word} names` }),
    inputs[0],
    ...extras,
    room,
    h('div', { class: 'name-side-foot' },
      addButton,
      h('label', { class: 'check' }, noIdea, h('span', { text: 'No name to suggest' })),
    ),
  )

  const restore = (names: string[], none: boolean) => {
    names.slice(0, inputs.length).forEach((name, i) => {
      inputs[i].value = name
      if (i > 0 && name.trim() !== '') extras[i - 1].hidden = false
    })
    addButton.hidden = !extras.some((e) => e.hidden)
    if (none) {
      noIdea.checked = true
      noIdea.dispatchEvent(new Event('change'))
    }
    const filled = inputs.map((input) => input.value.trim() !== '').lastIndexOf(true)
    last = Math.max(0, filled)
    keepRoom()
    showReaction()
  }
  return { inputs, noIdea, element, restore }
}

// Buttons. Tap one to pick it, tap it again to un-pick. `className` styles
// the group, like 'chips' for many small buttons. `reply`, if given, is what
// the baby says under the question about the answer picked; `unpicked` is
// what it says if they pick and then un-pick (nothing, if not given).
function choice<T extends string>(
  question: string,
  options: { value: T; label: string }[],
  { className = 'field', reply, unpicked }: { className?: string; reply?: (value: T) => BilingualLine; unpicked?: BilingualLine } = {},
) {
  let value: T | null = null
  let touched = false
  const said = h('p', { class: 'baby-says', hidden: true })
  const update = liveText(said, () => (!reply || !touched ? null : value ? reply(value) : (unpicked ?? null)))
  const onChange: (() => void)[] = []
  // Picks a value the same way a tap does: buttons, the baby's reply and
  // anything listening all follow. Used for taps and for a restored draft.
  const set = (next: T | null) => {
    value = next
    touched = touched || next !== null
    buttons.forEach((other, i) => other.setAttribute('aria-pressed', String(options[i].value === value)))
    update()
    onChange.forEach((f) => f())
  }
  const buttons = options.map((o) => {
    const b = h('button', { type: 'button', class: 'pill', 'aria-pressed': 'false', text: o.label })
    b.addEventListener('click', () => {
      touched = true
      set(value === o.value ? null : o.value)
    })
    return b
  })
  const element = h('div', { class: className, role: 'group', 'aria-label': question },
    h('p', { class: 'field-label', text: question }),
    h('div', { class: 'pills' }, ...buttons),
    said,
  )
  return { element, get: () => value, set, onChange: (f: () => void) => onChange.push(f) }
}

// The baby's line under the date: nothing until they
// guess, then a reply to the guess.
function babySays(get: () => string | number | null, question: Question) {
  const el = h('p', { class: 'baby-says', hidden: true })
  const update = liveText(el, () => {
    const answer = get()
    return answer === null || answer === '' ? null : babyReply(question, answer, settings.dueDate)
  })
  return { el, update }
}

// The baby by the guess counter: asleep at first, waking up as guesses come
// in. All four faces load with the page, so swapping them never flickers.
const MOOD_LABEL: Record<Mood, string> = {
  asleep: 'The baby is asleep',
  peeking: 'The baby opened one eye',
  smiling: 'The baby is smiling',
  laughing: 'The baby is laughing',
}
function babyFace(): { el: HTMLImageElement; show: (mood: Mood) => void } {
  for (const mood of Object.keys(MOOD_LABEL)) new Image().src = `/baby-${mood}.svg`
  const el = h('img', { class: 'baby-mood', width: 60, height: 60 })
  const show = (mood: Mood) => {
    el.src = `/baby-${mood}.svg`
    el.alt = MOOD_LABEL[mood]
  }
  show('asleep')
  return { el, show }
}

// ---------------------------------------------------------------- views

// `restore` is a saved draft to fill back in.
function formView(app: HTMLElement, restore?: StoredValues): HTMLElement {
  // At least one letter that is not a space, so "   " is caught here with a
  // clear message instead of failing at the database.
  const senderName = h('input', { type: 'text', id: 'sender', required: true, maxlength: 50, pattern: '.*\\S.*', title: 'Please type your name', autocomplete: 'name', autocapitalize: 'words' })
  const boys = nameSide('boy')
  const girls = nameSide('girl')
  const meaning = h('textarea', { id: 'meaning', rows: 2, maxlength: 500 })
  const doNotUse = h('input', { type: 'text', id: 'do-not-use', maxlength: 60, 'aria-describedby': 'do-not-use-hint' })

  const parents: { value: Parent; label: string }[] = [
    { value: 'mom', label: settings.momName },
    { value: 'dad', label: settings.dadName },
  ]
  // What the baby says back to each guess.
  const replyTo = (question: Question) => ({ reply: (value: string) => babyReply(question, value, settings.dueDate), unpicked: DEFAULT_REPLY })

  // What the baby will call them. Picking one makes the baby say hi.
  const relation = choice<Relation>('What will the baby call you?', RELATIONS.map((r) => ({ value: r.value, label: r.en })), { className: 'field chips' })
  const hello = h('p', { class: 'baby-hello', hidden: true })
  const updateHello = liveText(hello, () => greeting(relation.get()))
  relation.onChange(updateHello)

  const sex = choice<Sex>('Boy or girl?', [{ value: 'boy', label: 'Boy' }, { value: 'girl', label: 'Girl' }], replyTo('sex'))
  const date = h('input', {
    type: 'date',
    id: 'birth-date',
    min: shiftCalendarDate(settings.dueDate, -19),
    max: shiftCalendarDate(settings.dueDate, 19),
  })
  // Short questions so the one-tap guesses fit two to a row on a phone.
  const looksLike = choice<Parent>('Baby looks like?', parents, replyTo('looksLike'))
  const stricter = choice<Parent>('Stricter parent?', parents, replyTo('stricter'))
  const spoils = choice<Parent>('Spoils the baby more?', parents, replyTo('spoils'))
  const firstWord = choice<FirstWord>("Baby's first word?", [{ value: 'amma', label: 'Amma' }, { value: 'appa', label: 'Appa' }], replyTo('firstWord'))
  const birthTime = choice<BirthTime>('Born in the day or night?', [{ value: 'day', label: 'Day' }, { value: 'night', label: 'Night' }], replyTo('birthTime'))
  const hair = choice<Hair>('Hair at birth?', [{ value: 'lots', label: 'Lots of hair' }, { value: 'little', label: 'Hardly any' }], replyTo('hair'))
  // Three ranges, so nobody has to work out a slider.
  const weight = choice<WeightRange>("Baby's weight in kg?", WEIGHT_RANGES.map((r) => ({ value: r.value, label: r.label })), {
    className: 'field weight3',
    ...replyTo('weight'),
  })
  const dateSays = babySays(() => date.value, 'date')

  // A promise to the baby, and the baby's answer.
  const promise = choice<BabyPromise>('When you meet the baby, you will...', PROMISES.map((p) => ({ value: p.value, label: p.chip })), {
    className: 'field promise',
    reply: (value) => PROMISES.find((p) => p.value === value)!.reply,
  })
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
  const face = babyFace()
  const count = h('span', { role: 'status', text: guessProgress(answers()) })
  const counter = h('div', { class: 'game-count', 'data-mood': 'asleep' }, face.el, count)
  const updateCounter = () => {
    const all = answers()
    const mood = babyMood(guessesDone(all), all.length)
    count.textContent = guessProgress(all)
    // The counter's color changes with the baby's mood.
    counter.dataset.mood = mood
    face.show(mood)
    dateSays.update()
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
    h('div', { class: 'field' }, h('label', { for: 'birth-date', text: 'Birth date' }), date, dateSays.el),
  )
  for (const type of ['click', 'input', 'change']) game.addEventListener(type, updateCounter)

  const form = h('form', { class: 'card form', novalidate: false },
    h('div', { class: 'field' }, h('label', { for: 'sender', text: 'Your name' }), senderName),
    relation.element,
    hello,
    // Right above the name boxes, where it is needed.
    h('p', { class: 'names-hint', text: "We don't know yet if it's a boy or girl, so send one of each if you can." }),
    boys.element,
    girls.element,
    // Shown open, not folded away, so nobody misses them.
    h('div', { class: 'extras' },
      h('div', { class: 'field' }, h('label', { for: 'meaning' }, 'What does the name mean? ', h('span', { class: 'optional', text: '(optional)' })), meaning),
      h('div', { class: 'field' }, h('label', { for: 'do-not-use' }, 'Any name you do NOT want us to use? ', h('span', { class: 'optional', text: '(optional)' })), doNotUse,
        h('p', { class: 'small hint', id: 'do-not-use-hint', text: 'More than one is fine, just put commas between them.' }),
      ),
    ),
    // The game is open from the start. One-tap guesses come first, packed two
    // to a row, so it looks quick; the slower ones come last.
    game,
    promise.element,
    // Advice is not a guess, so it sits outside the game.
    h('div', { class: 'field' }, h('label', { for: 'advice' }, 'One piece of advice for us ', h('span', { class: 'optional', text: '(optional)' })), advice),
    h('div', { class: 'honeypot', 'aria-hidden': 'true' }, h('label', { text: 'Leave this empty' }, honeypot)),
    send,
    status,
  )

  const readValues = (): FormValues => ({
      senderName: senderName.value,
      boyNames: boys.inputs.map((i) => i.value),
      boyNoIdea: boys.noIdea.checked,
      girlNames: girls.inputs.map((i) => i.value),
      girlNoIdea: girls.noIdea.checked,
      meaning: meaning.value,
      doNotUse: doNotUse.value,
      guessSex: sex.get(),
      guessDate: date.value || null,
      guessWeight: weight.get(),
      guessLooksLike: looksLike.get(),
      guessStricter: stricter.get(),
      guessFirstWord: firstWord.get(),
      guessHair: hair.get(),
      guessBirthTime: birthTime.get(),
      guessSpoils: spoils.get(),
      relation: relation.get(),
      promise: promise.get(),
      advice: advice.value,
      honeypot: honeypot.value,
  })

  // Fill a saved draft back in, then bring the baby's lines and the counter
  // up to date, as if they had just tapped everything.
  if (restore) {
    senderName.value = restore.senderName
    boys.restore(restore.boyNames, restore.boyNoIdea)
    girls.restore(restore.girlNames, restore.girlNoIdea)
    meaning.value = restore.meaning
    doNotUse.value = restore.doNotUse
    advice.value = restore.advice
    date.value = restore.guessDate ?? ''
    relation.set(restore.relation ?? null)
    sex.set(restore.guessSex)
    firstWord.set(restore.guessFirstWord ?? null)
    looksLike.set(restore.guessLooksLike)
    stricter.set(restore.guessStricter)
    spoils.set(restore.guessSpoils ?? null)
    birthTime.set(restore.guessBirthTime ?? null)
    hair.set(restore.guessHair ?? null)
    weight.set(restore.guessWeight)
    promise.set(restore.promise ?? null)
    updateCounter()
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const values = readValues()

    send.disabled = true
    send.textContent = 'Sending...'
    status.textContent = ''
    const result = await sendEntry(values, {
      save: async (entry) => supabase.rpc('submit_entry', entry),
      serverNow,
      deadline: DEADLINE,
    })

    if (result === 'sent') {
      clearDraft()
      // A bot's send saves nothing, so nothing is kept for it either.
      if (values.honeypot.trim() === '') saveSent(values)
      return showPage(app, thanksView(app, values))
    }
    if (result === 'closed') return showPage(app, closedView())
    send.disabled = false
    send.textContent = 'Send my ideas'
    status.textContent = result === 'full'
      ? 'We have all the entries we can take. Thank you!'
      : 'Sorry, that did not go through. Please check your internet and try again.'
  })

  // Keep a copy on the phone half a second after the last change, language
  // included. The switch sits outside the form, so listen on the whole page.
  // A half-filled form that came back says so, with a way to clear it: on a
  // shared phone it may be someone else's.
  let kept: HTMLElement | null = null
  if (restore && hasContent(restore)) {
    const fresh = h('button', { type: 'button', class: 'link-button start-fresh' }, line('span', {}, START_FRESH))
    fresh.addEventListener('click', () => {
      clearDraft()
      showPage(app, formView(app))
    })
    kept = h('p', { class: 'kept-draft' }, line('span', {}, KEPT_DRAFT), ' ', fresh)
  }
  const view = h('div', {}, band(), h('div', { class: 'page' }, kept, intro(), form))
  let saving: ReturnType<typeof setTimeout> | undefined
  const saveSoon = () => {
    clearTimeout(saving)
    saving = setTimeout(() => {
      if (form.isConnected) saveDraft(readValues(), getLang())
    }, 500)
  }
  for (const type of ['input', 'change', 'click']) view.addEventListener(type, saveSoon)
  return view
}

// One line of the chat: a face, then a speech bubble in the chosen language.
// The baby jokes about itself, never about the reader. Wording checked by the parents.
function chatLine(face: HTMLElement, text: BilingualLine): HTMLElement {
  const said = h('p', {})
  liveText(said, () => text)
  return h('div', { class: 'chat' },
    h('span', { class: 'chat-who' }, face),
    h('div', { class: 'bubble' }, said),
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

// Their prediction card, as on the saved picture: a heading, the fun title,
// a line from the baby and their guesses. Null when there is nothing on it.
function predictionCard(values: StoredValues | FormValues): HTMLElement | null {
  // What the baby calls them, if they picked it; otherwise their first name.
  const who = callName(values.relation, values.senderName.trim().split(/\s+/)[0])
  const lines = predictionLines(values as FormValues, parentLabels)
  if (lines.length === 0) return null
  const title = cardTitle(values as FormValues, parentLabels)
  const quote = cardQuote(values as FormValues, who.en, settings.dueDate)
  const heading = h('h2', { class: 'prediction-title' })
  // The heading follows the switch: "Ajji's predictions" or "ಅಜ್ಜಿ ಏನಂತಾರ?".
  liveText(heading, () => ({ en: `${who.en}'s ${lines[0].label.endsWith('names') ? 'ideas' : 'predictions'}`, kn: `${who.kn} ಏನಂತಾರ?` }))
  return h('section', { class: 'card prediction' },
    h('div', { class: 'prediction-head' },
      h('div', {},
        heading,
        title && h('p', { class: 'prediction-tags', text: title }),
      ),
      h('img', { class: 'prediction-baby', src: '/baby-laughing.svg', alt: '', width: 56, height: 56 }),
    ),
    quote && h('p', { class: 'prediction-quote', text: quote }),
    h('dl', {}, ...lines.map((l) => h('div', { class: 'prediction-line' }, h('dt', { text: l.label }), h('dd', { text: l.value })))),
  )
}

// Right after a send: petals, the thank-you note, their card, then the
// button for the next person on the same phone.
// Opening the link again (`returning`): they have read the note already, so
// it is short. The baby says it was sent and the button comes first, where
// someone who does not scroll still sees it; their card follows.
function thanksView(app: HTMLElement, values: StoredValues | FormValues, { returning = false } = {}): HTMLElement {
  const who = callName(values.relation, values.senderName.trim().split(/\s+/)[0])
  const card = predictionCard(values)
  const again = h('button', { type: 'button', class: 'pill fill-again' }, line('span', {}, SEND_MORE))
  again.addEventListener('click', () => showPage(app, formView(app)))
  const cardPart = [card, card && saveButton(values), bilingual(CLOSEST_LINE, 'closest')]
  if (returning) {
    return h('div', { class: 'thanks returning' },
      band(),
      h('div', { class: 'page thanks-rest' },
        h('div', { class: 'baby-note welcome-back' },
          h('img', { src: '/baby-laughing.svg', alt: '', width: 56, height: 56 }),
          h('div', { class: 'bubble' }, bilingual(ALREADY_SENT, 'already-sent')),
        ),
        h('div', { class: 'save-card-box' }, again),
        ...cardPart,
      ),
    )
  }
  return h('div', { class: 'thanks' },
    petals(),
    renderThanksNote(who),
    h('div', { class: 'page thanks-rest' },
      card,
      card && saveButton(values),
      h('div', { class: 'save-card-box' }, again),
      bilingual(CLOSEST_LINE, 'closest'),
    ),
  )
}

// Saves the prediction card as a picture: the share sheet on phones, a
// download on laptops.
function saveButton(values: StoredValues | FormValues): HTMLElement {
  const button = h('button', { type: 'button', class: 'send save-card', text: 'Save my card' })
  const status = h('p', { class: 'small save-status', role: 'status' })
  button.addEventListener('click', async () => {
    button.disabled = true
    status.textContent = ''
    try {
      const content = cardContent(values as FormValues, parentLabels, settings.familyName, settings.dueDate)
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
  // A half-filled form can no longer be sent, so it is not kept.
  clearDraft()
  return h('div', {},
    band(),
    h('div', { class: 'page closed' },
    h('section', { class: 'card' },
      h('div', { class: 'baby-note closed-baby' },
        h('img', { src: '/baby-smiling.svg', alt: '', width: 56, height: 56 }),
        h('div', { class: 'bubble' }, bilingual(CLOSED_LINE)),
      ),
      h('p', { class: 'lead', text: 'Thank you! We are not taking new names anymore.' }),
      h('p', { text: 'Thank you to everyone who sent a name or a guess. We loved reading them.' }),
      h('p', { text: 'We will share the news when the baby arrives.' }),
      ),
    ),
  )
}

// After the birth: the baby announces its name. Everything here was typed by
// the parents on the private page; nothing comes from anyone's entry. Someone
// who sent ideas from this phone also sees their own card below.
function announcementView(a: Announcement, sent: StoredValues | null): HTMLElement {
  const closest = [a.closest_first, a.closest_second, a.closest_third].filter((c): c is string => Boolean(c && c.trim()))
  const title = h('h2', { class: 'announce-title' })
  liveText(title, () => ({ en: `${ANNOUNCEMENT.here.en} ${ANNOUNCEMENT.name.en} ${a.baby_name}`, kn: `${ANNOUNCEMENT.here.kn} ${ANNOUNCEMENT.name.kn} ${a.baby_name}` }))
  return h('div', {},
    band(),
    h('div', { class: 'page announce' },
      h('section', { class: 'card announce-card' },
        h('img', { class: 'announce-baby', src: '/baby-laughing.svg', alt: '', width: 96, height: 96 }),
        title,
        h('p', { class: 'announce-date', text: `Born ${longCalendarDate(a.birth_date)}, ${a.birth_date.slice(0, 4)}` }),
        a.suggested_by && h('div', { class: 'announce-part' },
          bilingual(ANNOUNCEMENT.suggestedBy, 'announce-label'),
          h('p', { class: 'announce-value', text: a.suggested_by }),
        ),
        closest.length > 0 && h('div', { class: 'announce-part' },
          bilingual(ANNOUNCEMENT.closest, 'announce-label'),
          h('ol', { class: 'announce-closest' }, ...closest.map((c) => h('li', { text: c }))),
        ),
        a.message && h('p', { class: 'announce-message', text: a.message }),
        h('img', { class: 'footprints', src: '/footprints.svg', alt: '', width: 40, height: 30 }),
      ),
      sent && predictionCard(sent),
    ),
  )
}
