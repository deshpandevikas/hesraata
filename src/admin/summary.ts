// Screens for the private page's Guesses and Notes tabs.
import { h } from '../dom'
import { longCalendarDate } from '../lib/dates'
import type { ParentLabels } from '../settings'
import type { SavedEntry } from './group'
import { renderClosest } from './closestView'
import { latestGuesses, sideCounts } from './closest'
import { renderKeepsake } from './keepsake'
import { adviceList, doNotUseList, familyVerdict, guessTallies, middleGuesses, promisesList, type Answer } from './views'

const kg = (n: number) => `${Number(n.toFixed(2))} kg`

function empty(text: string): HTMLElement {
  return h('p', { class: 'muted', text })
}

// One this-or-that question as a tug of war: left answer, a split bar, right answer.
function tug(question: string, left: string, leftCount: number, right: string, rightCount: number): HTMLElement {
  const total = leftCount + rightCount
  const fill = h('span', { class: 'tug-fill' })
  fill.style.width = `${total === 0 ? 50 : Math.round((leftCount / total) * 100)}%`
  return h('div', { class: `tug${total === 0 ? ' tug-empty' : ''}` },
    h('p', { class: 'tug-q', text: question }),
    h('div', { class: 'tug-row' },
      h('span', { class: 'tug-side' }, h('strong', { text: String(leftCount) }), ` ${left}`),
      h('span', { class: 'tug-bar', 'aria-hidden': 'true' }, fill),
      h('span', { class: 'tug-side tug-right' }, `${right} `, h('strong', { text: String(rightCount) })),
    ),
  )
}

// "Middle guess March 2nd (February 24th to March 8th)": no chart to read.
function middleLine(label: string, middle: string, first: string, last: string): HTMLElement {
  return h('p', { class: 'middle-line' },
    h('span', { class: 'tug-q', text: label }),
    h('span', {}, h('strong', { text: middle }), first === last ? '' : ` (guesses from ${first} to ${last})`),
  )
}

export function renderGuesses(entries: SavedEntry[], parents: ParentLabels): HTMLElement {
  // Count each person once, by their latest guesses.
  const latest = latestGuesses(entries)
  const v = familyVerdict(latest, parents)
  if (v.guessers === 0) return h('div', {}, empty('No guesses yet.'), renderClosest(entries, parents))
  const t = guessTallies(latest)
  const m = middleGuesses(latest)
  const sides = sideCounts(entries)
  return h('div', { class: 'guesses' },
    h('section', { class: 'verdict' },
      h('p', { class: 'verdict-kicker', text: `${v.guessers} ${v.guessers === 1 ? 'person has' : 'people have'} guessed` }),
      h('p', { class: 'verdict-text', text: v.sentence }),
      v.tooClose.length > 0 && h('p', { class: 'verdict-close', text: `Too close to call: ${v.tooClose.join(', ')}.` }),
    ),
    h('section', { class: 'entry tugs' },
      tug('Boy or girl', 'Boy', t.sex.boy, 'Girl', t.sex.girl),
      tug('Looks like', parents.mom, t.looksLike.mom, parents.dad, t.looksLike.dad),
      tug('Born', 'Day', t.birthTime.day, 'Night', t.birthTime.night),
      tug('Hair', 'Lots', t.hair.lots, 'Hardly any', t.hair.little),
      tug('First word', 'Amma', t.firstWord.amma, 'Appa', t.firstWord.appa),
      tug('Stricter', parents.mom, t.stricter.mom, parents.dad, t.stricter.dad),
      tug('Spoils the baby', parents.mom, t.spoils.mom, parents.dad, t.spoils.dad),
      // People, not guesses: which side of the family has sent in.
      tug(`People from each side${sides.both ? ` (${sides.both} from both)` : ''}`, `${parents.mom}'s`, sides.mom, `${parents.dad}'s`, sides.dad),
      m.date && middleLine('Birth date, middle guess', longCalendarDate(m.date.middle), longCalendarDate(m.date.first), longCalendarDate(m.date.last)),
      m.weight && middleLine('Weight, middle guess', kg(m.weight.middle), kg(m.weight.first), kg(m.weight.last)),
    ),
    renderClosest(entries, parents),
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

// The Notes tab: the "do not use" answers and the advice, once each, then
// two buttons. The keepsake only appears when printing.
export function renderNotes(entries: SavedEntry[], parents: ParentLabels, onDownload: () => void): HTMLElement {
  const print = h('button', { type: 'button', class: 'send', text: 'Print keepsake' })
  print.addEventListener('click', () => window.print())
  const download = h('button', { type: 'button', class: 'pill', text: 'Download backup' })
  download.addEventListener('click', onDownload)
  return h('div', {},
    h('div', { class: 'no-print' },
      answerList('Please do not use', doNotUseList(entries), 'Nobody has warned us off a name yet.'),
      answerList('Advice for us', adviceList(entries), 'No advice yet.'),
      answerList('Promises to the baby', promisesList(entries), 'No promises yet.'),
      h('div', { class: 'notes-buttons' }, print, download),
    ),
    h('div', { class: 'print-only' }, renderKeepsake(entries, parents)),
  )
}
