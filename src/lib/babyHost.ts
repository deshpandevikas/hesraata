// The baby hosts the page: what it will call each person, and the promises
// people can make to it. The Kannada spellings were checked by the parents.
import type { BilingualLine } from './language'

export type Relation =
  | 'ajja' | 'ajji' | 'muttajja' | 'muttajji' | 'kaka' | 'kaku' | 'maushi'
  | 'mama' | 'mami' | 'atya' | 'anna' | 'akka' | 'uncle' | 'aunty'

export const RELATIONS: { value: Relation; en: string; kn: string }[] = [
  { value: 'ajja', en: 'Ajja', kn: 'ಅಜ್ಜ' },
  { value: 'ajji', en: 'Ajji', kn: 'ಅಜ್ಜಿ' },
  { value: 'muttajja', en: 'Muttajja', kn: 'ಮುತ್ತಜ್ಜ' },
  { value: 'muttajji', en: 'Muttajji', kn: 'ಮುತ್ತಜ್ಜಿ' },
  { value: 'kaka', en: 'Kaka', kn: 'ಕಾಕಾ' },
  { value: 'kaku', en: 'Kaku', kn: 'ಕಾಕು' },
  { value: 'maushi', en: 'Maushi', kn: 'ಮೌಶಿ' },
  { value: 'mama', en: 'Mama', kn: 'ಮಾಮಾ' },
  { value: 'mami', en: 'Mami', kn: 'ಮಾಮಿ' },
  { value: 'atya', en: 'Atya', kn: 'ಅತ್ಯಾ' },
  { value: 'anna', en: 'Anna', kn: 'ಅಣ್ಣ' },
  { value: 'akka', en: 'Akka', kn: 'ಅಕ್ಕ' },
  { value: 'uncle', en: 'Uncle', kn: 'ಅಂಕಲ್' },
  { value: 'aunty', en: 'Aunty', kn: 'ಆಂಟಿ' },
]

export type Side = 'mom' | 'dad' | 'both'

export type BabyPromise = 'lullaby' | 'story' | 'piggyback' | 'mischief'

// chip: the button. text: after "When we meet, I will...", for the private
// page. short: for the card. reply: what the baby says back.
export const PROMISES: { value: BabyPromise; chip: string; text: string; short: string; reply: BilingualLine }[] = [
  { value: 'lullaby', chip: 'Sing you a lullaby', text: 'sing you a lullaby', short: 'a lullaby', reply: { en: 'A lullaby! I will try to stay awake for the end.' } },
  { value: 'story', chip: 'Tell you a story', text: 'tell you a story', short: 'a story', reply: { en: 'A story! I will remember. I have a very good memory.' } },
  { value: 'piggyback', chip: 'Give you a piggyback ride', text: 'give you a piggyback ride', short: 'a piggyback ride', reply: { en: 'A piggyback ride! I am already practicing holding on.' } },
  { value: 'mischief', chip: 'Teach you some mischief', text: 'teach you some mischief', short: 'some mischief', reply: { en: 'Some mischief! This one stays between us.' } },
]

const relationWord = (r: Relation) => RELATIONS.find((x) => x.value === r)!

// What the baby says once a relation is picked: "Hi, Ajji!".
export function greeting(relation: Relation | null): BilingualLine | null {
  if (!relation) return null
  const word = relationWord(relation)
  return { en: `Hi, ${word.en}!`, kn: `ಹಾಯ್ ${word.kn}!` }
}

// What the page calls them after that: the relation word, else their first name.
export function callName(relation: Relation | null | undefined, firstName: string): BilingualLine {
  if (!relation) return { en: firstName, kn: firstName }
  const word = relationWord(relation)
  return { en: word.en, kn: word.kn }
}
