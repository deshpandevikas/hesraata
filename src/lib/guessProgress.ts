// The counter shown on the guessing game. Each answer counts once it is picked
// or typed; blank text does not count.
export function guessesDone(answers: unknown[]): number {
  return answers.filter((a) => a !== null && a !== undefined && String(a).trim() !== '').length
}

// What the counter says: the baby waking up as the guesses come in.
const MOOD_TEXT = {
  asleep: (done: number, total: number) => `Zzz... ${done} of ${total}`,
  peeking: (done: number, total: number) => `One eye open. ${done} of ${total}`,
  smiling: (done: number, total: number) => `Now I'm smiling! ${done} of ${total}`,
  laughing: (_done: number, total: number) => `All ${total}! Nice one.`,
}

export function guessProgress(answers: unknown[]): string {
  const done = guessesDone(answers)
  return MOOD_TEXT[babyMood(done, answers.length)](done, answers.length)
}

export type Mood = 'asleep' | 'peeking' | 'smiling' | 'laughing'

// The baby wakes up as guesses come in: asleep at 0, one eye open from the
// very first guess to 4, smiling for 5 to 8, laughing when every guess is in.
export function babyMood(done: number, total: number): Mood {
  if (done >= total) return 'laughing'
  if (done >= 5) return 'smiling'
  if (done >= 1) return 'peeking'
  return 'asleep'
}
