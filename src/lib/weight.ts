// The weight guess: three ranges instead of an exact number, which is easier
// to tap. The cut-offs are compared in whole grams, never as fractions.
export type WeightRange = 'under' | 'middle' | 'over'

// label: the button. text: everywhere else.
export const WEIGHT_RANGES: { value: WeightRange; label: string; text: string }[] = [
  { value: 'under', label: 'Under 2.8', text: 'under 2.8 kg' },
  { value: 'middle', label: '2.8 to 3.5', text: '2.8 to 3.5 kg' },
  { value: 'over', label: 'Over 3.5', text: 'over 3.5 kg' },
]

export function weightText(range: WeightRange): string {
  return WEIGHT_RANGES.find((r) => r.value === range)!.text
}

// Which range a real weight falls in: 2.8 kg is in the middle, and so is 3.5 kg.
export function weightRange(kg: number): WeightRange {
  const grams = Math.round(kg * 1000)
  if (grams < 2800) return 'under'
  if (grams <= 3500) return 'middle'
  return 'over'
}
