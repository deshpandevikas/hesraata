// Screens for the private page's tabs: repeats, guesses and the lists.
import { h } from '../dom'
import { longCalendarDate } from '../lib/dates'
import type { ParentLabels } from '../settings'
import type { SavedEntry } from './group'
import { adviceList, dateGuesses, doNotUseList, guessTallies, repeatedNames, weightGuesses, type Answer } from './views'

function empty(text: string): HTMLElement {
  return h('p', { class: 'muted', text })
}

export function renderRepeats(entries: SavedEntry[]): HTMLElement {
  const repeats = repeatedNames(entries)
  if (repeats.length === 0) return empty('No name has come from two different people yet.')
  return h('div', {},
    h('p', { class: 'muted', text: 'Names more than one person thought of on their own. Similar spellings are grouped.' }),
    ...repeats.map((r) =>
      h('article', { class: 'entry' },
        h('header', { class: 'entry-head' },
          h('h3', { text: r.name }),
          h('span', { class: 'count-badge', text: `${r.suggestions.length} people` }),
        ),
        h('ul', { class: 'plain-list' },
          ...r.suggestions.map((s) => h('li', {}, h('strong', { text: s.spelling }), ` from ${s.sender}`)),
        ),
      ),
    ),
  )
}

function bar(label: string, count: number, total: number): HTMLElement {
  const width = total === 0 ? 0 : Math.round((count / total) * 100)
  const fill = h('span', { class: 'bar-fill' })
  fill.style.width = `${width}%`
  return h('div', { class: 'bar' },
    h('div', { class: 'bar-row' }, h('span', { text: label }), h('strong', { text: String(count) })),
    h('div', { class: 'bar-track' }, fill),
  )
}

export function renderGuesses(entries: SavedEntry[], parents: ParentLabels): HTMLElement {
  const t = guessTallies(entries)
  const dates = dateGuesses(entries)
  const weights = weightGuesses(entries)
  const sexTotal = t.sex.boy + t.sex.girl
  const lookTotal = t.looksLike.mom + t.looksLike.dad
  const strictTotal = t.stricter.mom + t.stricter.dad
  const wordTotal = t.firstWord.amma + t.firstWord.appa
  const hairTotal = t.hair.lots + t.hair.little
  const timeTotal = t.birthTime.day + t.birthTime.night
  const spoilTotal = t.spoils.mom + t.spoils.dad
  return h('div', {},
    h('section', { class: 'entry' },
      h('h3', { text: 'Boy or girl' }),
      bar('Boy', t.sex.boy, sexTotal),
      bar('Girl', t.sex.girl, sexTotal),
    ),
    h('section', { class: 'entry' },
      h('h3', { text: 'Looks like' }),
      bar(parents.mom, t.looksLike.mom, lookTotal),
      bar(parents.dad, t.looksLike.dad, lookTotal),
    ),
    h('section', { class: 'entry' },
      h('h3', { text: 'Stricter parent' }),
      bar(parents.mom, t.stricter.mom, strictTotal),
      bar(parents.dad, t.stricter.dad, strictTotal),
    ),
    h('section', { class: 'entry' },
      h('h3', { text: 'Spoils the baby more' }),
      bar(parents.mom, t.spoils.mom, spoilTotal),
      bar(parents.dad, t.spoils.dad, spoilTotal),
    ),
    h('section', { class: 'entry' },
      h('h3', { text: 'First word' }),
      bar('Amma', t.firstWord.amma, wordTotal),
      bar('Appa', t.firstWord.appa, wordTotal),
    ),
    h('section', { class: 'entry' },
      h('h3', { text: 'Hair' }),
      bar('Lots of hair', t.hair.lots, hairTotal),
      bar('Hardly any', t.hair.little, hairTotal),
    ),
    h('section', { class: 'entry' },
      h('h3', { text: 'Born in the day or at night' }),
      bar('Day', t.birthTime.day, timeTotal),
      bar('Night', t.birthTime.night, timeTotal),
    ),
    h('section', { class: 'entry' },
      h('h3', { text: 'Birth date guesses' }),
      dates.length
        ? h('ol', { class: 'plain-list' }, ...dates.map((d) => h('li', {}, h('strong', { text: longCalendarDate(d.date) }), ` ${d.sender}`)))
        : empty('No date guesses yet.'),
    ),
    h('section', { class: 'entry' },
      h('h3', { text: 'Weight guesses' }),
      weights.length
        ? h('ol', { class: 'plain-list' }, ...weights.map((w) => h('li', {}, h('strong', { text: `${w.kg.toFixed(1)} kg` }), ` ${w.sender}`)))
        : empty('No weight guesses yet.'),
    ),
  )
}

function answerList(title: string, list: Answer[], none: string): HTMLElement {
  return h('section', { class: 'entry' },
    h('h3', { text: title }),
    list.length
      ? h('ul', { class: 'plain-list' }, ...list.map((a) => h('li', {}, h('strong', { text: a.text }), ` from ${a.sender}`)))
      : empty(none),
  )
}

export function renderLists(entries: SavedEntry[]): HTMLElement {
  return h('div', {},
    answerList('Please do not use', doNotUseList(entries), 'Nobody has warned us off a name yet.'),
    answerList('Advice for us', adviceList(entries), 'No advice yet.'),
  )
}
