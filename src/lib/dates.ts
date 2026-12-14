// Date helpers that never depend on the phone's own time zone.

const DAY_MS = 24 * 60 * 60 * 1000

function ordinal(day: number): string {
  if (day % 100 >= 11 && day % 100 <= 13) return `${day}th`
  return `${day}${['th', 'st', 'nd', 'rd'][day % 10] ?? 'th'}`
}

// "January 15th" for a moment, as seen in the given time zone.
export function longDate(moment: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone }).formatToParts(moment)
  const month = parts.find((p) => p.type === 'month')?.value ?? ''
  const day = Number(parts.find((p) => p.type === 'day')?.value)
  return `${month} ${ordinal(day)}`
}

// "March 1st" for a calendar date written YYYY-MM-DD.
export function longCalendarDate(isoDate: string): string {
  return longDate(new Date(`${isoDate}T12:00:00Z`), 'UTC')
}

// A calendar date YYYY-MM-DD moved by some days.
export function shiftCalendarDate(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`)
  return new Date(d.getTime() + days * DAY_MS).toISOString().slice(0, 10)
}

export { DAY_MS }
