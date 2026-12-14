// Supabase logins must be emails, but the parents would rather type a short
// name. "dad" becomes dad@names.local, a made-up address that only exists
// as a login. A real email is used as typed.
export const LOGIN_DOMAIN = 'names.local'

export function loginEmail(typed: string): string {
  const tidy = typed.replace(/\s+/g, '').toLowerCase()
  return tidy.includes('@') ? tidy : `${tidy}@${LOGIN_DOMAIN}`
}
