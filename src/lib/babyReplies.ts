// What the baby says after each guess. English for every answer, so the line
// is never blank; Kannada is added line by line by the parents, and until then
// the English shows. The baby jokes about itself, never about the reader, and
// the two parents get the same wording so neither one is teased.
import type { ParentLabels } from '../settings'
import type { BilingualLine } from './language'

export type Question = 'sex' | 'firstWord' | 'looksLike' | 'stricter' | 'spoils' | 'birthTime' | 'hair' | 'weight' | 'date'

export const DEFAULT_REPLY: BilingualLine = { en: 'Go on, guess. I already know.' }

// Every question with every kind of answer, so a test can check each one.
export const ALL_ANSWERS: [Question, string | number][] = [
  ['sex', 'boy'], ['sex', 'girl'],
  ['firstWord', 'amma'], ['firstWord', 'appa'],
  ['looksLike', 'mom'], ['looksLike', 'dad'],
  ['stricter', 'mom'], ['stricter', 'dad'],
  ['spoils', 'mom'], ['spoils', 'dad'],
  ['birthTime', 'day'], ['birthTime', 'night'],
  ['hair', 'lots'], ['hair', 'little'],
  ['weight', 2.5], ['weight', 3.2], ['weight', 4],
  ['date', '2027-02-20'], ['date', '2027-03-01'], ['date', '2027-03-10'],
]

// `due` is the due date as YYYY-MM-DD. Weights are compared in whole grams.
export function babyReply(question: Question, answer: string | number, parents: ParentLabels, due: string): BilingualLine {
  const parent = answer === 'mom' || answer === 'dad' ? parents[answer] : ''
  switch (question) {
    case 'sex':
      return { en: `A ${answer}? I know the answer. I am not telling.` }
    case 'firstWord':
      return { en: `${answer === 'amma' ? 'Amma' : 'Appa'}. I have been practicing in here.` }
    case 'looksLike':
      return { en: `Looking like ${parent}? Lucky me.` }
    case 'stricter':
      return { en: `${parent} is the strict one? Then I know who to ask for sweets.` }
    case 'spoils':
      return { en: `${parent} will spoil me? ${parent} is my new favorite.` }
    case 'birthTime':
      return answer === 'day'
        ? { en: 'Daytime. I want everyone awake when I arrive.' }
        : { en: 'Night. Sorry, nobody sleeps that night.' }
    case 'hair':
      return answer === 'lots' ? { en: 'Bring a comb to the hospital.' } : { en: 'Hardly any? That saves on shampoo.' }
    case 'weight': {
      const grams = Math.round(Number(answer) * 1000)
      if (grams < 2800) return { en: 'Small, but I promise I will be loud.' }
      if (grams <= 3500) return { en: 'Just right. Easy to carry.' }
      return { en: 'Start lifting weights now.' }
    }
    case 'date': {
      const day = String(answer)
      if (day < due) return { en: 'Early? I do like a surprise.' }
      if (day === due) return { en: 'Right on time.' }
      return { en: 'Late? It is very comfortable in here.' }
    }
  }
}
