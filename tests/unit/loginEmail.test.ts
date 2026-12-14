// The private page login takes a short name like "dad" and turns it into the
// made-up email Supabase needs. A real email still works as typed.
import { describe, it, expect } from 'vitest'
import { loginEmail } from '../../src/lib/loginEmail'

describe('login name', () => {
  it('turns a short name into its made-up email, ignoring capitals and all spaces, and keeps real emails', () => {
    expect(loginEmail('dad')).toBe('dad@names.local')
    expect(loginEmail('  Dad ')).toBe('dad@names.local')
    expect(loginEmail('Admin@Local.Test')).toBe('admin@local.test')
    expect(loginEmail('Big Aunt')).toBe('bigaunt@names.local')
  })
})
