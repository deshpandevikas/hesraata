// The one Supabase connection. Uses only the public key; the database rules
// decide what it may do.
import { createClient } from '@supabase/supabase-js'
import { settings } from './settings'

export const supabase = createClient(settings.supabaseUrl, settings.supabaseAnonKey)

export async function serverNow(): Promise<Date> {
  const { data, error } = await supabase.rpc('server_now')
  if (error || typeof data !== 'string') throw new Error('no server time')
  return new Date(data)
}
