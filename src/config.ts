// The moment the form closes: end of Jan 15, US Pacific time
// (Jan 16, 1:30 pm in India). Change this one line and push to move it.
export const DEADLINE = new Date('2027-01-16T00:00:00-08:00')

// The time zone the deadline is written in, used to show its date.
export const DEADLINE_TIME_ZONE = 'America/Los_Angeles'

// Most names a person can add for each of boy and girl.
export const MAX_NAMES_PER_SIDE = 3

// Longest suggested name, matching the database rule. Kannada counts each
// vowel sign and joining mark as a character, so this is roomier than English needs.
export const MAX_NAME_LENGTH = 30
