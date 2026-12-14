// The lines on the thank-you "prediction card".
import type { ParentLabels } from '../settings'
import { longCalendarDate } from './dates'
import type { FormValues } from './submit'

export type CardLine = { label: string; value: string }

export function predictionLines(form: FormValues, parents: ParentLabels): CardLine[] {
  const lines: CardLine[] = []
  if (form.guessSex) lines.push({ label: 'Boy or girl', value: form.guessSex === 'boy' ? 'Boy' : 'Girl' })
  if (form.guessDate) lines.push({ label: 'Birthday', value: longCalendarDate(form.guessDate) })
  if (form.guessWeightKg !== null) lines.push({ label: 'Weight', value: `${form.guessWeightKg.toFixed(1)} kg` })
  if (form.guessLooksLike) lines.push({ label: 'Looks like', value: parents[form.guessLooksLike] })
  if (form.guessStricter) lines.push({ label: 'Stricter parent', value: parents[form.guessStricter] })
  if (form.guessFirstWord) lines.push({ label: 'First word', value: form.guessFirstWord === 'amma' ? 'Amma' : 'Appa' })
  if (form.guessHair) lines.push({ label: 'Hair', value: form.guessHair === 'lots' ? 'Lots of hair' : 'Hardly any' })
  if (form.guessBirthTime) lines.push({ label: 'Born', value: form.guessBirthTime === 'day' ? 'In the day' : 'At night' })
  if (form.guessSpoils) lines.push({ label: 'Spoils the baby more', value: parents[form.guessSpoils] })
  if (lines.length > 0) return lines

  // No guesses: show the names they sent instead, so the card is never empty.
  const boys = form.boyNoIdea ? [] : form.boyNames.map((n) => n.trim()).filter(Boolean)
  const girls = form.girlNoIdea ? [] : form.girlNames.map((n) => n.trim()).filter(Boolean)
  if (boys.length) lines.push({ label: 'Boy names', value: boys.join(', ') })
  if (girls.length) lines.push({ label: 'Girl names', value: girls.join(', ') })
  return lines
}
