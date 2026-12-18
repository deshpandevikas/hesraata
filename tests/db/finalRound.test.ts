// Database rules for the final round: the entry limit, the star history, the
// parents' own entries, promises kept, and the birth announcement.
import { execFileSync } from 'node:child_process'
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { cleanUp, loggedIn, savedEntry, submitEntry, superuser, uniqueSender, visitor } from './helpers'

let admin: SupabaseClient
let stranger: SupabaseClient

beforeAll(async () => {
  const run = Math.random().toString(36).slice(2, 8)
  admin = await loggedIn(`final-admin-${run}@example.test`, true)
  stranger = await loggedIn(`final-stranger-${run}@example.test`, false)
})

afterAll(async () => {
  await superuser().from('announcement').delete().eq('id', true)
  await superuser().from('name_story').delete().eq('id', true)
  await cleanUp()
})

// Runs SQL on the local database as its owner. The block always ends by
// raising "result:<value>", which undoes everything it did, so other tests
// running at the same time never see its rows.
// It runs psql inside the local database's own container, which works the
// same on a laptop and on GitHub.
function localSqlResult(sql: string): string {
  const container = execFileSync('docker', ['ps', '--filter', 'name=supabase_db_', '--format', '{{.Names}}']).toString().trim().split('\n')[0]
  if (!container) throw new Error('the local database is not running (npm run db:start)')
  // Passed as an argument, not through a shell, so $$ stays as written.
  // The raised error makes psql fail, and its message holds the result.
  let out = ''
  try {
    execFileSync('docker', ['exec', container, 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-tAc', sql], { stdio: ['ignore', 'pipe', 'pipe'] })
  } catch (error) {
    const e = error as { stdout?: Buffer; stderr?: Buffer }
    out = `${e.stdout ?? ''}${e.stderr ?? ''}`
  }
  const match = out.match(/result:(\S+)/)
  if (!match) throw new Error(`no result in: ${out}`)
  return match[1]
}

describe('entry limit', () => {
  it('saves entry 500 and refuses entry 501', () => {
    // The table is locked for the moment this takes, so nothing else can slip in.
    const result = localSqlResult(`
      do $$
      declare n int; saved_500th boolean := false; refused_501st boolean := false;
      begin
        lock table public.submissions in share row exclusive mode;
        select count(*) into n from public.submissions;
        insert into public.submissions (sender_name) select 'limit filler' from generate_series(1, 499 - n);
        perform public.submit_entry('limit entry 500');
        saved_500th := (select count(*) from public.submissions) = 500;
        begin
          perform public.submit_entry('limit entry 501');
        exception when sqlstate '54000' then refused_501st := true;
        end;
        raise exception 'result:%,%', saved_500th, refused_501st;
      end $$`)
    expect(result).toBe('t,t')
  })
})

describe('star history', () => {
  it('starring and unstarring each add one row, with who did it', async () => {
    const sender = uniqueSender('Starry')
    await submitEntry(visitor(), { sender_name: sender, boy_names: ['Ved'] })
    const [entry] = await savedEntry(sender)
    const nameId = entry.names[0].id

    await admin.from('names').update({ starred: true }).eq('id', nameId)
    await admin.from('names').update({ starred: false }).eq('id', nameId)
    // Saving the same value again is not a change, so it adds nothing.
    await admin.from('names').update({ starred: false }).eq('id', nameId)

    const { data } = await admin.from('star_history').select('*').eq('name_id', nameId).order('id')
    expect(data?.map((r) => r.starred)).toEqual([true, false])
    expect(data?.[0].changed_by).toMatch(/^final-admin-/)
  })

  it('a visitor or a non-admin cannot read it, and an admin cannot write it by hand', async () => {
    const sender = uniqueSender('Starry hidden')
    await submitEntry(visitor(), { sender_name: sender, girl_names: ['Diya'] })
    const [entry] = await savedEntry(sender)
    const nameId = entry.names[0].id
    await admin.from('names').update({ starred: true }).eq('id', nameId)

    expect((await visitor().from('star_history').select('*')).data ?? []).toHaveLength(0)
    expect((await stranger.from('star_history').select('*')).data ?? []).toHaveLength(0)

    await admin.from('star_history').insert({ name_id: nameId, starred: false })
    await admin.from('star_history').update({ starred: false }).eq('name_id', nameId)
    await admin.from('star_history').delete().eq('name_id', nameId)
    const { data } = await superuser().from('star_history').select('starred').eq('name_id', nameId)
    expect(data).toEqual([{ starred: true }])
  })
})

describe("the parents' own entries and promises kept", () => {
  it('an admin can mark an entry as ours and date a promise; a visitor cannot', async () => {
    const sender = uniqueSender('Amma')
    await submitEntry(visitor(), { sender_name: sender })
    const [entry] = await savedEntry(sender)

    await visitor().from('submissions').update({ from_parents: true, promise_kept_on: '2028-03-01' }).eq('id', entry.id)
    const [untouched] = await savedEntry(sender)
    expect(untouched.from_parents).toBe(false)
    expect(untouched.promise_kept_on).toBeNull()

    const { error } = await admin.from('submissions').update({ from_parents: true, promise_kept_on: '2028-03-01' }).eq('id', entry.id)
    expect(error).toBeNull()
    const [marked] = await savedEntry(sender)
    expect(marked.from_parents).toBe(true)
    expect(marked.promise_kept_on).toBe('2028-03-01')
  })
})

describe('announcement', () => {
  it('only an admin can write it; a visitor can read it but still no entries', async () => {
    const row = { baby_name: 'Test Baby', birth_date: '2027-03-02', message: 'Hello', suggested_by: 'Ajji', closest_first: 'Kaka' }
    await visitor().from('announcement').insert(row)
    await stranger.from('announcement').insert(row)
    expect((await superuser().from('announcement').select('*')).data ?? []).toHaveLength(0)

    const { error } = await admin.from('announcement').upsert(row)
    expect(error).toBeNull()
    // Only one announcement can exist.
    const second = await admin.from('announcement').insert({ ...row, id: false })
    expect(second.error).not.toBeNull()

    await visitor().from('announcement').update({ baby_name: 'Changed' }).eq('id', true)
    await visitor().from('announcement').delete().eq('id', true)
    const seen = await visitor().from('announcement').select('*')
    expect(seen.data?.[0]?.baby_name).toBe('Test Baby')

    await submitEntry(visitor(), { sender_name: uniqueSender('Still hidden'), boy_names: ['Ved'] })
    expect((await visitor().from('submissions').select('*')).data ?? []).toHaveLength(0)
    expect((await visitor().from('names').select('*')).data ?? []).toHaveLength(0)
  })

  it('why we chose the name is for admins only', async () => {
    const { error } = await admin.from('name_story').upsert({ why_chosen: 'Because' })
    expect(error).toBeNull()
    expect((await visitor().from('name_story').select('*')).data ?? []).toHaveLength(0)
    expect((await stranger.from('name_story').select('*')).data ?? []).toHaveLength(0)
    expect((await admin.from('name_story').select('why_chosen')).data).toEqual([{ why_chosen: 'Because' }])
  })
})

describe('the real answers from "The baby is here!"', () => {
  // Start from an empty table, whatever an earlier check by hand left behind.
  beforeAll(async () => {
    await superuser().from('baby_result').delete().eq('id', true)
  })
  afterAll(async () => {
    await superuser().from('baby_result').delete().eq('id', true)
  })

  it('an admin can save and read them; a visitor or a non-admin cannot', async () => {
    const result = { sex: 'girl', date: '2027-03-02', weightKg: 3.1 }
    await visitor().from('baby_result').upsert({ id: true, result })
    await stranger.from('baby_result').upsert({ id: true, result })
    expect((await superuser().from('baby_result').select('*')).data ?? []).toHaveLength(0)

    const { error } = await admin.from('baby_result').upsert({ id: true, result })
    expect(error).toBeNull()
    expect((await admin.from('baby_result').select('result')).data).toEqual([{ result }])
    expect((await visitor().from('baby_result').select('*')).data ?? []).toHaveLength(0)
    expect((await stranger.from('baby_result').select('*')).data ?? []).toHaveLength(0)
  })
})
