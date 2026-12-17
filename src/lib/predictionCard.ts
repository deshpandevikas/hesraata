// The lines on the thank-you "prediction card".
import type { ParentLabels } from '../settings'
import { longCalendarDate } from './dates'
import type { FormValues } from './submit'
import { PROMISES } from './babyHost'
import { weightText } from './weight'

export type CardLine = { label: string; value: string }

export function predictionLines(form: FormValues, parents: ParentLabels): CardLine[] {
  const lines: CardLine[] = []
  if (form.guessSex) lines.push({ label: 'Boy or girl', value: form.guessSex === 'boy' ? 'Boy' : 'Girl' })
  if (form.guessDate) lines.push({ label: 'Birthday', value: longCalendarDate(form.guessDate) })
  if (form.guessWeight) lines.push({ label: 'Weight', value: weightText(form.guessWeight) })
  if (form.guessLooksLike) lines.push({ label: 'Looks like', value: parents[form.guessLooksLike] })
  if (form.guessStricter) lines.push({ label: 'Stricter parent', value: parents[form.guessStricter] })
  if (form.guessFirstWord) lines.push({ label: 'First word', value: form.guessFirstWord === 'amma' ? 'Amma' : 'Appa' })
  if (form.guessHair) lines.push({ label: 'Hair', value: form.guessHair === 'lots' ? 'Lots of hair' : 'Hardly any' })
  if (form.guessBirthTime) lines.push({ label: 'Born', value: form.guessBirthTime === 'day' ? 'In the day' : 'At night' })
  if (form.guessSpoils) lines.push({ label: 'Spoils the baby more', value: parents[form.guessSpoils] })
  if (lines.length === 0) {
    // No guesses: show the names they sent instead, so the card is never empty.
    const boys = form.boyNoIdea ? [] : form.boyNames.map((n) => n.trim()).filter(Boolean)
    const girls = form.girlNoIdea ? [] : form.girlNames.map((n) => n.trim()).filter(Boolean)
    if (boys.length) lines.push({ label: 'Boy names', value: boys.join(', ') })
    if (girls.length) lines.push({ label: 'Girl names', value: girls.join(', ') })
  }
  const promise = PROMISES.find((p) => p.value === form.promise)
  if (promise) lines.push({ label: 'My promise to the baby', value: promise.short })
  return lines
}

// A fun title under their name on the card, from up to three of their
// guesses, always in this order: "Team Girl · Night Owl · Dad's Spoiler Squad".
export function cardTitle(form: FormValues, parents: ParentLabels): string | null {
  const tags = [
    form.guessSex && (form.guessSex === 'boy' ? 'Team Boy' : 'Team Girl'),
    form.guessBirthTime && (form.guessBirthTime === 'night' ? 'Night Owl' : 'Early Bird'),
    form.guessSpoils && `${parents[form.guessSpoils]}'s Spoiler Squad`,
    form.guessFirstWord && (form.guessFirstWord === 'amma' ? 'Team Amma' : 'Team Appa'),
    form.guessHair && (form.guessHair === 'lots' ? 'Comb Carrier' : 'Shampoo Saver'),
    form.guessWeight === 'over' && 'Heavyweight Backer',
  ].filter((t): t is string => Boolean(t))
  return tags.length ? tags.slice(0, 3).join(' · ') : null
}

// One line from the baby about the person, for the card: "Ajji thinks I'm a
// night owl." It talks about them, not to them, because the card gets
// forwarded. Built from the first of their guesses in this order; null when
// they made none. The baby calls the parents Amma and Appa, never by name.
export function cardQuote(form: FormValues, who: string, dueDate: string): string | null {
  const parent = (p: 'mom' | 'dad') => (p === 'mom' ? 'Amma' : 'Appa')
  const about =
    (form.guessBirthTime && (form.guessBirthTime === 'night' ? "I'm a night owl" : "I'm an early bird")) ||
    (form.guessSex && `I'm a ${form.guessSex}`) ||
    (form.guessHair && (form.guessHair === 'lots' ? "I'll have lots of hair" : "I'll be bald and proud")) ||
    (form.guessFirstWord && `my first word will be ${form.guessFirstWord === 'amma' ? 'Amma' : 'Appa'}`) ||
    (form.guessLooksLike && `I'll look like ${parent(form.guessLooksLike)}`) ||
    (form.guessSpoils && `${parent(form.guessSpoils)} will spoil me most`) ||
    (form.guessStricter && `${parent(form.guessStricter)} will be the strict one`) ||
    (form.guessWeight &&
      { under: "I'll be a little one", middle: "I'll be just the right size", over: "I'll be a heavyweight" }[form.guessWeight]) ||
    (form.guessDate &&
      (form.guessDate < dueDate ? "I'll come early" : form.guessDate === dueDate ? "I'll be right on time" : "I'll come late"))
  return about ? `${who} thinks ${about}.` : null
}
