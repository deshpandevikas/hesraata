// Is the form open, and how many days are left. Works only with exact moments
// (milliseconds), so a viewer in India and one in the US always agree.
import { DEADLINE, DEADLINE_TIME_ZONE } from '../config'
import { DAY_MS, longDate } from './dates'

export function isOpen(now: Date, deadline: Date = DEADLINE): boolean {
  return now.getTime() < deadline.getTime()
}

// Whole days left, rounded up: 15 hours left is "1 day left".
export function daysLeft(now: Date, deadline: Date = DEADLINE): number {
  return Math.max(0, Math.ceil((deadline.getTime() - now.getTime()) / DAY_MS))
}

export function countdownText(now: Date, deadline: Date = DEADLINE): string {
  const n = daysLeft(now, deadline)
  return `${n} ${n === 1 ? 'day' : 'days'} left to send yours in.`
}

// The last day to send, like "January 15th". The deadline is midnight at the
// end of that day, so step back one millisecond to land on it.
export function lastDayLabel(deadline: Date = DEADLINE): string {
  return longDate(new Date(deadline.getTime() - 1), DEADLINE_TIME_ZONE)
}
