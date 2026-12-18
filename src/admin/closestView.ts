// "The baby is here!": the parents enter the real answers and see who guessed
// closest, with a top-3 card to screenshot. The answers are saved in the
// database (baby_result), so both parents' phones see the same ones.
import { h, clear } from '../dom'
import { longCalendarDate } from '../lib/dates'
import type { ParentLabels } from '../settings'
import type { SavedEntry } from './group'
import { rankGuesses, type BabyResult } from './closest'

// Where the answers were kept before they moved to the database. Read once,
// so answers typed in on this phone earlier are not lost; see page.ts.
const OLD_STORE = 'hesraata-baby-result'

export function loadOldBabyResult(): BabyResult | null {
  try {
    const saved = localStorage.getItem(OLD_STORE)
    return saved ? (JSON.parse(saved) as BabyResult) : null
  } catch {
    return null
  }
}

export function forgetOldBabyResult(): void {
  try {
    localStorage.removeItem(OLD_STORE)
  } catch {
    // Nothing to do.
  }
}

// The saved answers and how to save new ones.
export type ResultStore = { current: BabyResult | null; save: (result: BabyResult) => void }

type Field = { key: keyof BabyResult; label: string; options?: [string, string][]; type?: 'date' | 'number' }

function fields(parents: ParentLabels): Field[] {
  const parent: [string, string][] = [['mom', parents.mom], ['dad', parents.dad]]
  return [
    { key: 'sex', label: 'Boy or girl', options: [['boy', 'Boy'], ['girl', 'Girl']] },
    { key: 'date', label: 'Birth date', type: 'date' },
    { key: 'weightKg', label: 'Weight in kg', type: 'number' },
    { key: 'birthTime', label: 'Born', options: [['day', 'In the day'], ['night', 'At night']] },
    { key: 'hair', label: 'Hair', options: [['lots', 'Lots of hair'], ['little', 'Hardly any']] },
    { key: 'looksLike', label: 'Looks like', options: parent },
    { key: 'firstWord', label: 'First word', options: [['amma', 'Amma'], ['appa', 'Appa']] },
    { key: 'stricter', label: 'Stricter parent', options: parent },
    { key: 'spoils', label: 'Spoils the baby more', options: parent },
  ]
}

function form(parents: ParentLabels, current: BabyResult | null, onSave: (r: BabyResult) => void): HTMLElement {
  const inputs = new Map<keyof BabyResult, HTMLInputElement | HTMLSelectElement>()
  const rows = fields(parents).map((f) => {
    const id = `real-${f.key}`
    const value = current?.[f.key]
    const input = f.options
      ? h('select', { id }, h('option', { value: '', text: 'Not known yet' }), ...f.options.map(([v, t]) => h('option', { value: v, text: t })))
      : h('input', { id, type: f.type ?? 'text', ...(f.type === 'number' ? { step: '0.01', min: '0.5', max: '7', inputmode: 'decimal' } : {}) })
    input.value = value === undefined ? '' : String(value)
    inputs.set(f.key, input)
    return h('div', { class: 'field' }, h('label', { for: id, text: f.label }), input)
  })
  const save = h('button', { type: 'submit', class: 'send', text: 'See who guessed closest' })
  const el = h('form', { class: 'closest-form' }, ...rows, save)
  el.addEventListener('submit', (event) => {
    event.preventDefault()
    const result: Record<string, string | number> = {}
    for (const [key, input] of inputs) {
      if (input.value === '') continue
      result[key] = key === 'weightKg' ? Number(input.value) : input.value
    }
    onSave(result as BabyResult)
  })
  return el
}

const PLACES = ['1st', '2nd', '3rd']

export function renderClosest(entries: SavedEntry[], parents: ParentLabels, store: ResultStore): HTMLElement {
  const box = h('section', { class: 'entry closest' })
  const draw = (result: BabyResult | null, editing: boolean) => {
    clear(box)
    box.append(h('h3', { text: 'Who guessed closest' }))
    if (editing || !result) {
      if (!result) {
        box.append(h('p', { class: 'muted', text: 'Once the baby arrives, enter what you know to see who guessed closest.' }))
        const start = h('button', { type: 'button', class: 'pill', text: 'Enter the real answers' })
        start.addEventListener('click', () => {
          start.remove()
          box.append(form(parents, null, save))
        })
        if (!editing) return void box.append(start)
      }
      return void box.append(form(parents, result, save))
    }

    const ranked = rankGuesses(entries, result)
    const known = [
      result.sex && (result.sex === 'boy' ? 'a boy' : 'a girl'),
      result.date && longCalendarDate(result.date),
      result.weightKg !== undefined && `${Number(result.weightKg.toFixed(2))} kg`,
    ].filter(Boolean).join(', ')
    const top = ranked.filter((r) => r.rank <= 3)
    box.append(
      h('div', { class: 'card prediction winners' },
        h('h2', { class: 'prediction-title', text: 'Who guessed closest' }),
        known && h('p', { class: 'winners-baby', text: `It's ${known}!` }),
        h('dl', {}, ...top.map((r) => h('div', { class: 'prediction-line' }, h('dt', { text: `${PLACES[r.rank - 1]}  ${r.sender}` }), h('dd', { text: `${r.points} points` })))),
      ),
      h('p', { class: 'muted', text: 'Screenshot the card above to share it. Everyone:' }),
      h('ol', { class: 'plain-list ranking' },
        ...ranked.map((r) => h('li', {}, h('strong', { text: `${r.sender}: ${r.points}` }), r.notes.length ? ` (${r.notes.join(', ')})` : '')),
      ),
    )
    const edit = h('button', { type: 'button', class: 'link-button', text: 'Change the real answers' })
    edit.addEventListener('click', () => draw(result, true))
    box.append(edit)
  }
  const save = (result: BabyResult) => {
    store.save(result)
    draw(result, false)
  }
  draw(store.current, false)
  return box
}
