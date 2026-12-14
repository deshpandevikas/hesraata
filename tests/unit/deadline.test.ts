// The deadline and countdown must be the same moment for every viewer,
// whatever time zone their phone is set to.
import { describe, it, expect, afterEach } from 'vitest'
import { isOpen, countdownText } from '../../src/lib/deadline'

const originalTz = process.env.TZ
afterEach(() => {
  process.env.TZ = originalTz
})

// Runs the same check with the phone set to India time and to US time.
function inBothTimeZones(check: () => void) {
  for (const tz of ['Asia/Kolkata', 'America/New_York']) {
    process.env.TZ = tz
    check()
  }
}

describe('deadline', () => {
  it('is open at 11:59 pm Jan 15 Pacific and closed one minute later, in India and the US', () => {
    const deadline = new Date('2027-01-16T00:00:00-08:00')
    const oneMinuteBefore = new Date('2027-01-15T23:59:00-08:00')
    const atDeadline = new Date('2027-01-16T00:00:00-08:00')

    inBothTimeZones(() => {
      expect(isOpen(oneMinuteBefore, deadline)).toBe(true)
      expect(isOpen(atDeadline, deadline)).toBe(false)
    })
  })

  it('shows the same days left in India and the US, and "1 day" on the last day', () => {
    const deadline = new Date('2027-01-16T00:00:00-08:00')
    // Evening of Jan 5 in India is morning of Jan 5 in New York: same moment.
    const sameMoment = new Date('2027-01-05T19:30:00+05:30')
    const lastDay = new Date('2027-01-15T09:00:00-08:00')

    const seen: string[] = []
    inBothTimeZones(() => seen.push(countdownText(sameMoment, deadline)))
    expect(seen[0]).toBe('11 days left to send yours in.')
    expect(seen[1]).toBe(seen[0])

    expect(countdownText(lastDay, deadline)).toBe('1 day left to send yours in.')
  })
})
