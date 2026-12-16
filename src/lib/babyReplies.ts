// What the baby says after each guess, in English only (a parents' choice),
// so it shows in English in Kannada mode too. The baby jokes about itself,
// never about the reader, and the two parents get the same wording.
import type { BilingualLine } from './language'

export type Question = 'sex' | 'firstWord' | 'looksLike' | 'stricter' | 'spoils' | 'birthTime' | 'hair' | 'weight' | 'date'

export const DEFAULT_REPLY: BilingualLine = { en: "Go on, guess. I won't tell anyone. I can't talk yet." }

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
// The baby calls the parents Amma and Appa, never by name.
export function babyReply(question: Question, answer: string | number, due: string): BilingualLine {
  const parent = answer === 'mom' ? 'Amma' : 'Appa'
  switch (question) {
    case 'sex':
      return { en: `A ${answer}? My lips are sealed. Mostly because I have no teeth.` }
    case 'firstWord':
      return answer === 'amma' ? { en: "Amma first. Appa, please don't cry." } : { en: "Appa first. Amma, please don't cry." }
    case 'looksLike':
      return { en: `${parent}'s face? Fine, but I'm keeping my own cheeks.` }
    case 'stricter':
      return { en: `${parent} is strict? Noted. I'll do my mischief at Ajji's house.` }
    case 'spoils':
      return { en: `${parent} spoils me? Perfect. I already have a list.` }
    case 'birthTime':
      return answer === 'day' ? { en: "Daytime. I'm not waking anyone up. Yet." } : { en: 'Night, obviously. Sleep is for grown-ups.' }
    case 'hair':
      return answer === 'lots' ? { en: 'Lots of hair? Get the coconut oil ready.' } : { en: 'Bald and proud. Very low maintenance.' }
    case 'weight': {
      const grams = Math.round(Number(answer) * 1000)
      if (grams < 2800) return { en: 'Small, but my cry will be full size.' }
      if (grams <= 3500) return { en: 'Just right. Easy to pass around at every function.' }
      return { en: 'Heavy? Blame the laddoos.' }
    }
    case 'date': {
      const day = String(answer)
      if (day < due) return { en: "Early? I don't want to miss the party." }
      if (day === due) return { en: 'On the due date. The first one in this family to be on time.' }
      return { en: "Late? I'm on Indian Standard Time." }
    }
  }
}
