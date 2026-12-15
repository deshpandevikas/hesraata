// Screens for the private page's Guesses and Notes tabs.
import { h } from '../dom'
import { DAY_MS, longCalendarDate } from '../lib/dates'
import { settings, type ParentLabels } from '../settings'
import type { SavedEntry } from './group'
import { renderClosest } from './closestView'
import { renderKeepsake } from './keepsake'
import { adviceList, dateGuesses, doNotUseList, familyVerdict, guessTallies, weightGuesses, type Answer } from './views'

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

const dayNumber = (iso: string) => Math.round(new Date(`${iso}T12:00:00Z`).getTime() / DAY_MS)

// Birth-date guesses as dots on a line around the due date. Tap a dot to see who.
function dateStrip(entries: SavedEntry[]): HTMLElement {
  const dates = dateGuesses(entries)
  if (dates.length === 0) return empty('No date guesses yet.')
  const due = settings.dueDate
  const first = dayNumber(dates[0].date) < dayNumber(due) ? dates[0].date : due
  const last = dayNumber(dates[dates.length - 1].date) > dayNumber(due) ? dates[dates.length - 1].date : due
  const span = Math.max(1, dayNumber(last) - dayNumber(first))
  const at = (iso: string) => `${((dayNumber(iso) - dayNumber(first)) / span) * 100}%`
  const who = h('p', { class: 'strip-who muted', text: 'Tap a dot to see who guessed it.' })
  const byDate = new Map<string, string[]>()
  for (const d of dates) byDate.set(d.date, [...(byDate.get(d.date) ?? []), d.sender])
  const track = h('div', { class: 'strip' }, h('span', { class: 'strip-due', title: 'Due date' }))
  ;(track.lastChild as HTMLElement).style.left = at(due)
  for (const [date, people] of byDate) {
    const dot = h('button', { type: 'button', class: 'strip-dot', 'aria-label': `${longCalendarDate(date)}: ${people.length}`, text: people.length > 1 ? String(people.length) : '' })
    dot.style.left = at(date)
    dot.addEventListener('click', () => { who.textContent = `${longCalendarDate(date)}: ${people.join(', ')}` })
    track.append(dot)
  }
  return h('div', {},
    track,
    h('div', { class: 'strip-ends' }, h('span', { text: longCalendarDate(first) }), h('span', { class: 'strip-due-label', text: `due ${longCalendarDate(due)}` }), h('span', { text: longCalendarDate(last) })),
    who,
  )
}

// Weight guesses as dots on a ruler, with the middle guess marked.
function weightRuler(entries: SavedEntry[]): HTMLElement {
  const weights = weightGuesses(entries)
  if (weights.length === 0) return empty('No weight guesses yet.')
  const grams = weights.map((w) => Math.round(w.kg * 1000))
  const lo = Math.min(2500, grams[0])
  const hi = Math.max(4500, grams[grams.length - 1])
  const at = (g: number) => `${((g - lo) / (hi - lo)) * 100}%`
  const middle = grams[Math.floor((grams.length - 1) / 2)]
  const who = h('p', { class: 'strip-who muted', text: `Middle guess: ${(middle / 1000).toFixed(1)} kg. Tap a dot to see who.` })
  const byWeight = new Map<number, string[]>()
  weights.forEach((w, i) => byWeight.set(grams[i], [...(byWeight.get(grams[i]) ?? []), w.sender]))
  const track = h('div', { class: 'strip' }, h('span', { class: 'strip-due', title: 'Middle guess' }))
  ;(track.lastChild as HTMLElement).style.left = at(middle)
  for (const [g, people] of byWeight) {
    const kg = `${(g / 1000).toFixed(1)} kg`
    const dot = h('button', { type: 'button', class: 'strip-dot', 'aria-label': `${kg}: ${people.length}`, text: people.length > 1 ? String(people.length) : '' })
    dot.style.left = at(g)
    dot.addEventListener('click', () => { who.textContent = `${kg}: ${people.join(', ')}` })
    track.append(dot)
  }
  return h('div', {},
    track,
    h('div', { class: 'strip-ends' }, h('span', { text: `${(lo / 1000).toFixed(1)} kg` }), h('span', { text: `${(hi / 1000).toFixed(1)} kg` })),
    who,
  )
}

export function renderGuesses(entries: SavedEntry[], parents: ParentLabels): HTMLElement {
  const v = familyVerdict(entries, parents)
  if (v.guessers === 0) return h('div', {}, empty('No guesses yet.'), renderClosest(entries, parents))
  const t = guessTallies(entries)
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
    ),
    h('section', { class: 'entry' }, h('h3', { text: 'Birth date' }), dateStrip(entries)),
    h('section', { class: 'entry' }, h('h3', { text: 'Weight' }), weightRuler(entries)),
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

// The Notes tab: the "do not use" answers, the advice, and the keepsake.
export function renderNotes(entries: SavedEntry[], parents: ParentLabels): HTMLElement {
  const print = h('button', { type: 'button', class: 'send no-print', text: 'Print or save the keepsake as PDF' })
  print.addEventListener('click', () => window.print())
  return h('div', {},
    h('div', { class: 'no-print' },
      answerList('Please do not use', doNotUseList(entries), 'Nobody has warned us off a name yet.'),
      answerList('Advice for us', adviceList(entries), 'No advice yet.'),
      print,
    ),
    renderKeepsake(entries, parents),
  )
}
