// The counter shown on the guessing game. Each answer counts once it is picked
// or typed; blank text does not count.
export function guessProgress(answers: unknown[]): string {
  const done = answers.filter((a) => a !== null && a !== undefined && String(a).trim() !== '').length
  const total = answers.length
  return done === total ? `All ${total}! Nice one.` : `${done} of ${total} guessed`
}

export type Mood = 'asleep' | 'peeking' | 'smiling' | 'laughing'

// The baby wakes up as guesses come in: asleep for 0 to 2, one eye open for
// 3 to 5, smiling for 6 to 8, laughing when every guess is in.
export function babyMood(done: number, total: number): Mood {
  if (done >= total) return 'laughing'
  if (done >= 6) return 'smiling'
  if (done >= 3) return 'peeking'
  return 'asleep'
}
