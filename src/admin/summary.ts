// Screens for the private page's Guesses and Notes tabs.
import { h } from '../dom'
import { longCalendarDate } from '../lib/dates'
import type { ParentLabels } from '../settings'
import type { SavedEntry } from './group'
import { latestGuesses } from './closest'
import { WEIGHT_RANGES } from '../lib/weight'
import { renderKeepsake, type Edition, type KeepsakeOptions } from './keepsake'
import { keepsakeFile } from './oneFile'
import { adviceList, doNotUseList, familyVerdict, guessTallies, middleGuesses, promisesList, type Answer } from './views'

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

// "Middle guess March 2nd, from February 24th to March 8th": no chart to read.
function middleLine(label: string, middle: string, first: string, last: string): HTMLElement {
  return h('div', { class: 'tug' },
    h('p', { class: 'tug-q', text: label }),
    h('p', { class: 'middle-line' }, 'Middle guess ', h('strong', { text: middle }), first === last ? '' : `, from ${first} to ${last}`),
  )
}

// Weight has three answers: one bar in three parts, the counts under it.
function threeWay(question: string, parts: { label: string; count: number }[]): HTMLElement {
  const total = parts.reduce((sum, p) => sum + p.count, 0)
  const bar = h('span', { class: 'three-bar', 'aria-hidden': 'true' })
  parts.forEach((p, i) => {
    const piece = h('span', { class: `three-part three-${i}` })
    piece.style.width = `${total === 0 ? 0 : (p.count / total) * 100}%`
    bar.append(piece)
  })
  return h('div', { class: `tug${total === 0 ? ' tug-empty' : ''}` },
    h('p', { class: 'tug-q', text: question }),
    bar,
    h('p', { class: 'three-legend' }, ...parts.map((p, i) => h('span', {}, h('i', { class: `three-dot three-${i}`, 'aria-hidden': 'true' }), h('strong', { text: String(p.count) }), ` ${p.label}`))),
  )
}

export function renderGuesses(entries: SavedEntry[], parents: ParentLabels): HTMLElement {
  // Count each person once, by their latest guesses.
  const latest = latestGuesses(entries)
  const v = familyVerdict(latest, parents)
  if (v.guessers === 0) return empty('No guesses yet.')
  const t = guessTallies(latest)
  const m = middleGuesses(latest)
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
      threeWay('Weight', WEIGHT_RANGES.map((r) => ({ label: `${r.label} kg`, count: t.weight[r.value] }))),
      m.date && middleLine('Birth date', longCalendarDate(m.date.middle), longCalendarDate(m.date.first), longCalendarDate(m.date.last)),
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

// Each promise with a date box beside it, filled in when the promise is kept.
function promisesBox(entries: SavedEntry[], onKept: (entry: SavedEntry, date: string | null) => void): HTMLElement {
  const list = promisesList(entries)
  return h('section', { class: 'entry' },
    h('h3', { text: 'Promises to the baby' }),
    list.length > 0 && h('p', { class: 'muted small', text: 'Fill in a date once the promise is kept. Leave it empty until then.' }),
    list.length
      ? h('ul', { class: 'plain-list promises-kept' }, ...list.map((p) => {
          const kept = h('input', { type: 'date', class: 'kept-on', 'aria-label': `Date ${p.sender} kept the promise` })
          kept.value = p.keptOn ?? ''
          kept.addEventListener('change', () => onKept(p.entry, kept.value || null))
          return h('li', {},
            h('span', {}, h('strong', { text: p.sender }), ` will ${p.text}`),
            h('label', { class: 'kept-label' }, 'Kept on ', kept),
          )
        }))
      : empty('No promises yet.'),
  )
}

export type NotesOptions = {
  onDownload: () => void
  onKept: (entry: SavedEntry, date: string | null) => void
  // Everything the keepsake needs besides the entries; the edition is picked here.
  keepsake: Omit<KeepsakeOptions, 'edition'>
}

// The Notes tab: the "do not use" answers, the advice and the promises, then
// the keepsake buttons. A tick box picks the family or the private edition.
// The keepsake itself only appears when printing.
export function renderNotes(entries: SavedEntry[], parents: ParentLabels, options: NotesOptions): HTMLElement {
  const edition = (): Edition => (privateBox.checked ? 'private' : 'family')
  const printArea = h('div', { class: 'print-only' })
  const drawKeepsake = () => printArea.replaceChildren(renderKeepsake(entries, parents, { ...options.keepsake, edition: edition() }))
  const privateBox = h('input', { type: 'checkbox', id: 'private-edition' })
  privateBox.addEventListener('change', drawKeepsake)
  drawKeepsake()

  const print = h('button', { type: 'button', class: 'send', text: 'Print keepsake' })
  print.addEventListener('click', () => window.print())
  const oneFile = h('button', { type: 'button', class: 'pill', text: 'Save the keepsake as one file' })
  oneFile.addEventListener('click', () => {
    const page = keepsakeFile(renderKeepsake(entries, parents, { ...options.keepsake, edition: edition() }), 'Hesraata keepsake')
    download(new Blob([page], { type: 'text/html' }), `hesraata-keepsake-${edition()}.html`)
  })
  const backup = h('button', { type: 'button', class: 'pill', text: 'Download backup' })
  backup.addEventListener('click', options.onDownload)
  return h('div', {},
    h('div', { class: 'no-print' },
      answerList('Please do not use', doNotUseList(entries), 'Nobody has warned us off a name yet.'),
      answerList('Advice for us', adviceList(entries), 'No advice yet.'),
      promisesBox(entries, options.onKept),
      h('label', { class: 'check edition-check' }, privateBox, h('span', { text: 'Private edition for the child: add our notes and the names we starred' })),
      h('div', { class: 'notes-buttons' }, print, oneFile, backup),
    ),
    printArea,
  )
}

// Saves a file to the laptop or phone.
export function download(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const a = h('a', { href: url, download: fileName })
  document.body.append(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
