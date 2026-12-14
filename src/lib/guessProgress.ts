// The counter shown on the guessing game. Each answer counts once it is picked
// or typed; blank text does not count.
export function guessProgress(answers: unknown[]): string {
  const done = answers.filter((a) => a !== null && a !== undefined && String(a).trim() !== '').length
  const total = answers.length
  return done === total ? `All ${total}! Nice one.` : `${done} of ${total} guessed`
}
