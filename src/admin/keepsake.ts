// The print keepsake: every entry on one page, laid out to print or save as
// a PDF. Leaves out stars and notes so it can be shared with family.
import { h } from '../dom'
import { longCalendarDate } from '../lib/dates'
import type { ParentLabels } from '../settings'
import type { SavedEntry } from './group'
import { adviceList, count, doNotUseList, guessTallies, promisesList } from './views'
import { latestGuesses } from './closest'
import { RELATIONS } from '../lib/babyHost'
import { WEIGHT_RANGES, weightText } from '../lib/weight'

function oldestFirst(entries: SavedEntry[]): SavedEntry[] {
  return [...entries].sort((a, b) => a.created_at.localeCompare(b.created_at))
}

function guessLine(e: SavedEntry, parents: ParentLabels): string {
  return [
    e.guess_sex && (e.guess_sex === 'boy' ? 'Boy' : 'Girl'),
    e.guess_date && longCalendarDate(e.guess_date),
    e.guess_weight && weightText(e.guess_weight),
    e.guess_looks_like && `looks like ${parents[e.guess_looks_like]}`,
    e.guess_stricter && `${parents[e.guess_stricter]} is stricter`,
    e.guess_first_word && `first word ${e.guess_first_word === 'amma' ? 'Amma' : 'Appa'}`,
    e.guess_hair && (e.guess_hair === 'lots' ? 'lots of hair' : 'hardly any hair'),
    e.guess_birth_time && (e.guess_birth_time === 'day' ? 'born in the day' : 'born at night'),
    e.guess_spoils && `${parents[e.guess_spoils]} spoils the baby more`,
  ]
    .filter(Boolean)
    .join(' · ')
}

function keepsakeEntry(e: SavedEntry, parents: ParentLabels): HTMLElement {
  const boys = e.names.filter((n) => n.gender === 'boy').map((n) => n.name)
  const girls = e.names.filter((n) => n.gender === 'girl').map((n) => n.name)
  const guesses = guessLine(e, parents)
  return h('article', { class: 'ks-entry' },
    // With what the baby will call them, if they picked it: "Asha (Maushi)".
    h('h3', { text: [e.sender_name, RELATIONS.find((r) => r.value === e.relation)?.en].filter(Boolean).join(' (') + (e.relation ? ')' : '') }),
    boys.length > 0 && h('p', {}, h('span', { class: 'ks-label', text: 'Boy ' }), boys.join(', ')),
    girls.length > 0 && h('p', {}, h('span', { class: 'ks-label', text: 'Girl ' }), girls.join(', ')),
    e.meaning && h('p', { class: 'ks-meaning', text: e.meaning }),
    guesses && h('p', { class: 'ks-guesses', text: guesses }),
  )
}

export function renderKeepsake(entries: SavedEntry[], parents: ParentLabels): HTMLElement {
  const all = oldestFirst(entries)
  const avoid = doNotUseList(all)
  const advice = adviceList(all)
  const promises = promisesList(all)
  // Each person once, by their latest guesses, like the Guesses tab.
  const t = guessTallies(latestGuesses(all))

  return h('div', { class: 'keepsake' },
    h('header', { class: 'ks-head' },
      h('p', { class: 'game-kicker', text: 'Hesraata' }),
      h('h1', { text: 'Names from the people who love you' }),
      h('p', { class: 'muted', text: `${count(all.length, 'entry', 'entries')}, sent before you were born.` }),
    ),
    h('section', { class: 'ks-entries' }, ...all.map((e) => keepsakeEntry(e, parents))),
    avoid.length > 0 &&
      h('section', { class: 'ks-section' },
        h('h2', { text: 'Please do not use' }),
        h('ul', {}, ...avoid.map((a) => h('li', {}, h('strong', { text: a.text }), ` from ${a.sender}`))),
      ),
    advice.length > 0 &&
      h('section', { class: 'ks-section' },
        h('h2', { text: 'Advice for your parents' }),
        h('ul', {}, ...advice.map((a) => h('li', {}, `"${a.text}" `, h('span', { class: 'muted', text: `from ${a.sender}` })))),
      ),
    promises.length > 0 &&
      h('section', { class: 'ks-section' },
        h('h2', { text: 'Promises to you' }),
        h('ul', {}, ...promises.map((p) => h('li', {}, `${p.sender} will ${p.text}.`))),
      ),
    h('section', { class: 'ks-section' },
      h('h2', { text: 'What everyone guessed' }),
      h('p', { text: `Boy ${t.sex.boy}, Girl ${t.sex.girl}` }),
      h('p', { text: `Looks like ${parents.mom} ${t.looksLike.mom}, ${parents.dad} ${t.looksLike.dad}` }),
      h('p', { text: `Stricter parent: ${parents.mom} ${t.stricter.mom}, ${parents.dad} ${t.stricter.dad}` }),
      h('p', { text: `First word: Amma ${t.firstWord.amma}, Appa ${t.firstWord.appa}` }),
      h('p', { text: `Hair: Lots ${t.hair.lots}, Hardly any ${t.hair.little}` }),
      h('p', { text: `Born: Day ${t.birthTime.day}, Night ${t.birthTime.night}` }),
      h('p', { text: `Spoils the baby more: ${parents.mom} ${t.spoils.mom}, ${parents.dad} ${t.spoils.dad}` }),
      h('p', { text: `Weight: ${WEIGHT_RANGES.map((r) => `${r.text} ${t.weight[r.value]}`).join(', ')}` }),
    ),
  )
}
