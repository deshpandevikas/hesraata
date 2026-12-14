// Connects the tests to the local Supabase started with `npm run db:start`.
// The keys here are the fixed demo keys every local Supabase uses. They are not
// the keys of the live project and give no access to it.
import { execSync } from 'node:child_process'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

type LocalStatus = { API_URL: string; ANON_KEY: string; SERVICE_ROLE_KEY: string }

const status: LocalStatus = JSON.parse(
  execSync('npx supabase status -o json', { stdio: ['ignore', 'pipe', 'ignore'] }).toString(),
)

const noSession = { auth: { persistSession: false, autoRefreshToken: false } }

// A visitor opening the public page: only the public key, not logged in.
export function visitor(): SupabaseClient {
  return createClient(status.API_URL, status.ANON_KEY, noSession)
}

// Used only to set up and inspect test data, never by the app.
export function superuser(): SupabaseClient {
  return createClient(status.API_URL, status.SERVICE_ROLE_KEY, noSession)
}

// Everything a test run creates, so cleanUp() can remove it afterwards.
const createdSenders = new Set<string>()
const createdUsers: { id: string; email: string }[] = []

// A logged-in user. If isAdmin, their email is put in the admins table.
export async function loggedIn(email: string, isAdmin: boolean): Promise<SupabaseClient> {
  const su = superuser()
  const password = 'test-password-123'
  const created = await su.auth.admin.createUser({ email, password, email_confirm: true })
  if (created.data.user) createdUsers.push({ id: created.data.user.id, email })
  if (isAdmin) {
    const { error } = await su.from('admins').upsert({ email })
    if (error) throw new Error(`could not add admin: ${error.message}`)
  }
  const client = createClient(status.API_URL, status.ANON_KEY, noSession)
  const { error } = await client.auth.signInWithPassword({ email, password })
  if (error) throw new Error(`could not log in: ${error.message}`)
  return client
}

// A sender name unique to this test run, so runs never see each other's rows.
export function uniqueSender(label: string): string {
  const sender = `${label} ${Math.random().toString(36).slice(2, 8)}`
  createdSenders.add(sender)
  return sender
}

// Removes this run's entries (their names go with them), test logins and
// admin rows, so the local database only holds what a person typed in.
export async function cleanUp(): Promise<void> {
  const su = superuser()
  if (createdSenders.size) await su.from('submissions').delete().in('sender_name', [...createdSenders])
  for (const user of createdUsers) {
    await su.from('admins').delete().eq('email', user.email)
    await su.auth.admin.deleteUser(user.id)
  }
  createdSenders.clear()
  createdUsers.length = 0
}

export type Entry = {
  sender_name: string
  boy_names?: string[]
  girl_names?: string[]
  meaning?: string | null
  do_not_use?: string | null
  guess_sex?: string | null
  guess_date?: string | null
  guess_weight_kg?: number | null
  guess_looks_like?: string | null
  guess_stricter?: string | null
  advice?: string | null
}

// What the public page sends: one call that saves the entry and its names.
export function submitEntry(client: SupabaseClient, entry: Entry) {
  return client.rpc('submit_entry', {
    sender_name: entry.sender_name,
    boy_names: entry.boy_names ?? [],
    girl_names: entry.girl_names ?? [],
    meaning: entry.meaning ?? null,
    do_not_use: entry.do_not_use ?? null,
    guess_sex: entry.guess_sex ?? null,
    guess_date: entry.guess_date ?? null,
    guess_weight_kg: entry.guess_weight_kg ?? null,
    guess_looks_like: entry.guess_looks_like ?? null,
    guess_stricter: entry.guess_stricter ?? null,
    advice: entry.advice ?? null,
  })
}

// Finds an entry by sender, bypassing the rules, to check what was really saved.
export async function savedEntry(sender: string) {
  const { data, error } = await superuser()
    .from('submissions')
    .select('*, names(*)')
    .eq('sender_name', sender)
  if (error) throw new Error(`could not inspect: ${error.message}`)
  return data
}
