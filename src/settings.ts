// Personal details come from environment variables (set in .env.local on the
// laptop and in Vercel's settings when live), so none of them are in the repo.
const env = import.meta.env

export const settings = {
  supabaseUrl: env.VITE_SUPABASE_URL ?? '',
  supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY ?? '',
  familyName: env.VITE_FAMILY_NAME ?? 'Family',
  momName: env.VITE_MOM_NAME ?? 'Mom',
  dadName: env.VITE_DAD_NAME ?? 'Dad',
  // When the baby is expected, in words, as in "We are expecting our first baby in ___".
  dueWindow: env.VITE_DUE_WINDOW ?? 'the spring',
  // The due date as YYYY-MM-DD. Only used to limit the birth-date guesses.
  dueDate: env.VITE_DUE_DATE ?? '2027-03-01',
  // The private page's address, like /some-long-words. Never a default that ships.
  adminPath: env.VITE_ADMIN_PATH ?? '',
}

export type ParentLabels = { mom: string; dad: string }

export const parentLabels: ParentLabels = { mom: settings.momName, dad: settings.dadName }
